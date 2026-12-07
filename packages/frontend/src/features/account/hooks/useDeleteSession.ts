import type { Session } from '@/features/account/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { SESSIONS } from './useSessions';
import { deleteSession } from '@/features/account/sessions.service';

const useDeleteSession = (sessionId) => {
  const queryClient = useQueryClient();
  const { mutate, ...rest } = useMutation({
    mutationFn: () => deleteSession(sessionId),
    onSuccess: () => {
      queryClient.setQueryData<Session[]>([SESSIONS], (cache) =>
        cache?.filter((session) => session._id !== sessionId)
      );
    },
  });

  return { deleteSession: mutate, ...rest };
};

export default useDeleteSession;
