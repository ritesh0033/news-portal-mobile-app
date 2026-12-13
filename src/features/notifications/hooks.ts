import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Edition } from '@/lib/edition';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import * as api from './api';

export const notificationKeys = {
  list: (e: Edition) => [e, 'notifications'] as const,
};

export function useNotifications(options?: { refetchInterval?: number | false }) {
  const edition = useEdition();
  const signedIn = useIsSignedIn(edition);
  return useInfiniteQuery({
    queryKey: notificationKeys.list(edition),
    queryFn: ({ pageParam, signal }) => api.getNotifications({ page: pageParam, signal }),
    initialPageParam: 1,
    getNextPageParam: (last, _all, page) => (last.next ? page + 1 : undefined),
    enabled: signedIn,
    staleTime: 10_000,
    refetchOnMount: 'always',
    refetchInterval: signedIn ? (options?.refetchInterval ?? 30_000) : false,
    refetchIntervalInBackground: false,
  });
}

/** Live count of unread notifications loaded for the active edition. */
export function useUnreadNotificationsCount(): number {
  const { data } = useNotifications();
  if (!data?.pages) return 0;
  let count = 0;
  for (const page of data.pages) {
    for (const item of page.results) {
      if (!item.is_read) count += 1;
    }
  }
  return count;
}

export function useMarkNotificationRead() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.list(edition) }),
  });
}
