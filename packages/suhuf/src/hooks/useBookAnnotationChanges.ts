import {
  useMutation,
  useMutationState,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  annotationQueryKey,
  createBookAnnotation,
  deleteBookAnnotation,
  getBookAnnotations,
  updateBookAnnotation,
  type BookAnnotation,
} from '../services/suhuf.service';

type AnnotationPages = InfiniteData<
  Omit<Awaited<ReturnType<typeof getBookAnnotations>>, 'items'> & {
    items: VisibleBookAnnotation[];
  }
>;
type CreateAnnotation = Parameters<typeof createBookAnnotation>[0];
type PendingCreate = { input: CreateAnnotation; id: string; label: string };
export type VisibleBookAnnotation = BookAnnotation & {
  pending?: boolean;
  optimisticId?: string;
};

const createKey = [...annotationQueryKey, 'create'];
const deleteKey = [...annotationQueryKey, 'delete'];
const editKey = [...annotationQueryKey, 'edit'];
type EditComment = { id: string; comment: string };
let lastPendingId = 0;

export function nextPendingAnnotationId() {
  return `pending:${++lastPendingId}`;
}

export function useCreateBookAnnotation(save = createBookAnnotation) {
  const client = useQueryClient();
  const persist = save === createBookAnnotation;
  return useMutation({
    mutationKey: persist ? createKey : undefined,
    mutationFn: ({ input }: PendingCreate) => save(input),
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
      client.setQueryData<AnnotationPages>(
        [...annotationQueryKey, saved.source],
        (data) => {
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
        }
      );
      void client.invalidateQueries({ queryKey: annotationQueryKey });
    },
  });
}

export function useDeleteBookAnnotation() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: deleteKey,
    mutationFn: (id: string) => deleteBookAnnotation(id),
    onSuccess: (_, id) => {
      client.setQueriesData<AnnotationPages>(
        { queryKey: annotationQueryKey },
        (data) =>
          data?.pages && {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              items: (page.items ?? []).filter((item) => item._id !== id),
            })),
          }
      );
      void client.invalidateQueries({ queryKey: annotationQueryKey });
    },
  });
}

export function useEditBookComment(update = updateBookAnnotation) {
  const client = useQueryClient();
  const persist = update === updateBookAnnotation;
  return useMutation({
    mutationKey: persist ? editKey : undefined,
    mutationFn: ({ id, comment }: EditComment) => update(id, { comment }),
    onSuccess: (saved, { id }) => {
      if (!persist) return;
      client.setQueriesData<AnnotationPages>(
        { queryKey: annotationQueryKey },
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
      void client.invalidateQueries({ queryKey: annotationQueryKey });
    },
  });
}

export function useVisibleBookAnnotations(
  data?: AnnotationPages,
  source?: string
): VisibleBookAnnotation[] {
  const pendingCreates = useMutationState({
    filters: { mutationKey: createKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as PendingCreate,
  });
  const pendingDeletes = useMutationState({
    filters: { mutationKey: deleteKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as string,
  });
  const pendingEdits = useMutationState({
    filters: { mutationKey: editKey, status: 'pending' },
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
