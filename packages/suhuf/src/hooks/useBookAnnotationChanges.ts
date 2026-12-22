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
  type BookAnnotation,
} from '../suhuf.service';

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
      for (const key of [
        [...annotationQueryKey, 'all'],
        [...annotationQueryKey, saved.source],
      ]) {
        client.setQueryData<AnnotationPages>(key, (data) => {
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
      }
      void client.invalidateQueries({ queryKey: annotationQueryKey });
    },
  });
}

export function useDeleteBookAnnotation() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: deleteKey,
    mutationFn: deleteBookAnnotation,
    onSuccess: (_, id) => {
      client.setQueriesData<AnnotationPages>(
        { queryKey: annotationQueryKey },
        (data) =>
          data && {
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
  return useMemo(() => {
    const saved = (
      data?.pages.flatMap((page) => page.items ?? []) ?? []
    ).filter((item) => !pendingDeletes.includes(item._id));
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
  }, [data, pendingCreates, pendingDeletes, source]);
}
