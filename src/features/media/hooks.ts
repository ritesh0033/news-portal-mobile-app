import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Edition } from '@/lib/edition';
import { useEdition } from '@/stores/preferences.store';
import * as api from './api';
import type { MediaType, PhotoOfTheDay } from './types';

export const mediaKeys = {
  list: (e: Edition, type?: MediaType) => [e, 'media', 'list', type ?? 'all'] as const,
  detail: (e: Edition, id: number) => [e, 'media', 'detail', id] as const,
  photoToday: (e: Edition) => [e, 'photo-of-the-day', 'today'] as const,
  photoArchive: (e: Edition) => [e, 'photo-of-the-day', 'archive'] as const,
  photoDetail: (e: Edition, id: number) => [e, 'photo-of-the-day', 'detail', id] as const,
  photoComments: (id: number) => ['photo-of-the-day', 'comments', id] as const,
};

export function useMediaList(type?: MediaType) {
  const edition = useEdition();
  return useQuery({
    queryKey: mediaKeys.list(edition, type),
    queryFn: ({ signal }) => api.getMediaList({ type, signal }),
    staleTime: 5 * 60_000,
  });
}

export function useMediaDetail(id: number) {
  const edition = useEdition();
  return useQuery({
    queryKey: mediaKeys.detail(edition, id),
    queryFn: ({ signal }) => api.getMediaDetail(id, signal),
    staleTime: 5 * 60_000,
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function usePhotoOfTheDay() {
  const edition = useEdition();
  return useQuery({
    queryKey: mediaKeys.photoToday(edition),
    queryFn: ({ signal }) => api.getPhotoOfTheDay(signal),
    staleTime: 5 * 60_000,
  });
}

export function usePhotoArchive() {
  const edition = useEdition();
  return useInfiniteQuery({
    queryKey: mediaKeys.photoArchive(edition),
    queryFn: ({ pageParam, signal }) => api.getPhotoArchive(pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, _all, lastPage) => (last.next ? lastPage + 1 : undefined),
    staleTime: 5 * 60_000,
  });
}

export function usePhotoDetail(id: number) {
  const edition = useEdition();
  return useQuery({
    queryKey: mediaKeys.photoDetail(edition, id),
    queryFn: ({ signal }) => api.getPhotoById(id, signal),
    staleTime: 5 * 60_000,
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useTogglePhotoLike(id: number) {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (liked: boolean) => api.setPhotoLiked(id, liked),
    onSuccess: (res) => {
      const patch = (old: PhotoOfTheDay | null | undefined) =>
        old && old.id === id ? { ...old, liked: res.liked, like_count: res.like_count } : old;
      queryClient.setQueryData(mediaKeys.photoToday(edition), patch);
      queryClient.setQueryData(mediaKeys.photoDetail(edition, id), patch);
    },
  });
}

export function usePhotoComments(id: number) {
  return useQuery({
    queryKey: mediaKeys.photoComments(id),
    queryFn: ({ signal }) => api.getPhotoComments(id, signal),
    staleTime: 60_000,
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function usePostPhotoComment(id: number) {
  const edition = useEdition();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api.postPhotoComment(id, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: mediaKeys.photoComments(id) });
      queryClient.invalidateQueries({ queryKey: mediaKeys.photoDetail(edition, id) });
      queryClient.invalidateQueries({ queryKey: mediaKeys.photoToday(edition) });
    },
  });
}
