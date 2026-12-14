import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Edition } from '@/lib/edition';
import { useEdition } from '@/stores/preferences.store';
import { useIsSignedIn } from '@/stores/session.store';
import * as api from './api';
import type { NotePayload } from './types';

export const noteKeys = {
  all: (e: Edition) => [e, 'notes'] as const,
  list: (e: Edition, date?: string) => [e, 'notes', 'list', date ?? null] as const,
  detail: (e: Edition, id: number) => [e, 'notes', 'detail', id] as const,
};

export function useNotes(date?: string) {
  const edition = useEdition();
  const signedIn = useIsSignedIn(edition);
  return useInfiniteQuery({
    queryKey: noteKeys.list(edition, date),
    queryFn: ({ pageParam, signal }) => api.listNotes({ page: pageParam, date, signal }),
    initialPageParam: 1,
    getNextPageParam: (last, _all, page) => (last.next ? page + 1 : undefined),
    enabled: signedIn,
    staleTime: 30_000,
  });
}

export function useNote(id: number) {
  const edition = useEdition();
  const signedIn = useIsSignedIn(edition);
  return useQuery({
    queryKey: noteKeys.detail(edition, id),
    queryFn: ({ signal }) => api.getNote(id, signal),
    enabled: signedIn && id > 0,
    staleTime: 30_000,
  });
}

export function useCreateNote() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NotePayload) => api.createNote(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteKeys.all(edition) }),
  });
}

export function useUpdateNote(id: number) {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: NotePayload) => api.updateNote(id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteKeys.all(edition) }),
  });
}

export function useDeleteNote() {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.deleteNote(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: noteKeys.all(edition) }),
  });
}
