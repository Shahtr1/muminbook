import {
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useContext, useMemo } from 'react';
import {
  annotationQueryKey,
  createBookAnnotation,
  deleteBookAnnotation,
  getBookAnnotations,
  updateBookAnnotation,
  type BookAnnotation,
} from '../services/suhuf.service';

import { SuhufWorkspaceContext } from '../workspace/SuhufWorkspaceContext';

type AnnotationPages = InfiniteData<
  Omit<Awaited<ReturnType<typeof getBookAnnotations>>, 'items'> & {
    items: VisibleBookAnnotation[];
  }
>;
type CreateAnnotation = Parameters<typeof createBookAnnotation>[1];
type PendingCreate = { input: CreateAnnotation; id: string; label: string };
export type VisibleBookAnnotation = BookAnnotation & {
  pending?: boolean;
  optimisticId?: string;
};

function useAnnotationScope() {
  // Custom preview mutations are also rendered outside a workspace.
  const workspaceId = useContext(SuhufWorkspaceContext)?.suhuf._id;
  return { workspaceId, key: [...annotationQueryKey(workspaceId)] };
}
type EditComment = { id: string; comment: string };
let lastPendingId = 0;

export function nextPendingAnnotationId() {
  return `pending:${++lastPendingId}`;
}

export function useCreateBookAnnotation(
  save?: (input: CreateAnnotation) => Promise<BookAnnotation>
) {
  const client = useQueryClient();
  const { workspaceId, key } = useAnnotationScope();
  const createKey = [...key, 'create'];
  const persist = !save;
  return useMutation({
    mutationKey: persist ? createKey : undefined,
    mutationFn: ({ input }: PendingCreate) =>
      save ? save(input) : createBookAnnotation(workspaceId!, input),
    onSuccess: (result, variables) => {
      if (
        !persist ||
        !client.getMutationCache().find({
          mutationKey: createKey,
          predicate: (mutation) => mutation.state.variables === variables,
        })
      )
        return;
      const { id } = variables;
      const saved = { ...result, status: 'current' as const, optimisticId: id };
      client.setQueryData<AnnotationPages>([...key, saved.source], (data) => {
        if (
          !data?.pages.length ||
          data.pages.some((page) =>
            page.items?.some((item) => item._id === saved._id)
          )
        )
          return data;
        const [first, ...remaining] = data.pages;
        return {
          ...data,
          pages: [
            { ...first, items: [saved, ...(first.items ?? [])] },
            ...remaining,
          ],
        };
      });
      void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useDeleteBookAnnotation() {
  const client = useQueryClient();
  const { workspaceId, key } = useAnnotationScope();
  return useMutation({
    mutationKey: [...key, 'delete'],
    mutationFn: (id: string) => deleteBookAnnotation(workspaceId!, id),
    onSuccess: (_, id) => {
      client.setQueriesData<AnnotationPages>(
        { queryKey: key },
        (data) =>
          data?.pages && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: (page.items ?? []).filter((item) => item._id !== id),
            })),
          }
      );
      void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useEditBookComment(
  update?: (id: string, data: { comment: string }) => Promise<BookAnnotation>
) {
  const client = useQueryClient();
  const { workspaceId, key } = useAnnotationScope();
  const persist = !update;
  return useMutation({
    mutationKey: persist ? [...key, 'edit'] : undefined,
    mutationFn: ({ id, comment }: EditComment) =>
      update
        ? update(id, { comment })
        : updateBookAnnotation(workspaceId!, id, { comment }),
    onSuccess: (saved, { id }) => {
      if (!persist) return;
      client.setQueriesData<AnnotationPages>(
        { queryKey: key },
        (data) =>
          data?.pages && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: (page.items ?? []).map((item) =>
                item._id === id
                  ? {
                      ...item,
                      comment: saved.comment,
                      updatedAt: saved.updatedAt,
                    }
                  : item
              ),
            })),
          }
      );
      void client.invalidateQueries({ queryKey: key });
    },
  });
}

export function useVisibleBookAnnotations(
  data?: AnnotationPages,
  source?: string
): VisibleBookAnnotation[] {
  const { key } = useAnnotationScope();
  const pendingCreates = useMutationState({
    filters: {
      mutationKey: [...key, 'create'],
      exact: true,
      status: 'pending',
    },
    select: (mutation) => mutation.state.variables as PendingCreate,
  });
  const pendingDeletes = useMutationState({
    filters: {
      mutationKey: [...key, 'delete'],
      exact: true,
      status: 'pending',
    },
    select: (mutation) => mutation.state.variables as string,
  });
  const pendingEdits = useMutationState({
    filters: { mutationKey: [...key, 'edit'], exact: true, status: 'pending' },
    select: (mutation) => mutation.state.variables as EditComment,
  });
  return useMemo(() => {
    const edits = new Map(pendingEdits.map((edit) => [edit.id, edit.comment]));
    const saved = (data?.pages.flatMap((page) => page.items ?? []) ?? [])
      .filter(
        (item) =>
          (!source || item.source === source) &&
          !pendingDeletes.includes(item._id)
      )
      .map((item) => {
        const comment = edits.get(item._id);
        return comment !== undefined
          ? { ...item, comment, pending: true }
          : item;
      });
    const pending = pendingCreates
      .filter(
        ({ input, id }) =>
          (!source || input.source === source) &&
          !saved.some((item) => item.optimisticId === id)
      )
      .map(({ id, input, label }): VisibleBookAnnotation => ({
        ...input,
        _id: id,
        uuid: input.passage,
        passage: String(input.passage),
        label,
        edition: '',
        kind: '',
        offset: 0,
        createdAt: '',
        updatedAt: '',
        status: 'current',
        pending: true,
      }));
    return [...pending.reverse(), ...saved];
  }, [data, pendingCreates, pendingDeletes, pendingEdits, source]);
}
