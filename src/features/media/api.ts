import { apiFetch } from '@/api/client';
import { isNotFound } from '@/api/errors';
import type { Paginated } from '@/types/api';
import type { MediaDetail, MediaListItem, MediaType, PhotoComment, PhotoOfTheDay } from './types';

export function getMediaList(params: { type?: MediaType; page?: number; signal?: AbortSignal } = {}): Promise<Paginated<MediaListItem>> {
  return apiFetch('/media/', {
    editioned: true,
    signal: params.signal,
    query: { type: params.type, page: params.page },
  });
}

export function getMediaDetail(id: number, signal?: AbortSignal): Promise<MediaDetail> {
  return apiFetch(`/media/${id}/`, { editioned: true, signal });
}

export async function getPhotoOfTheDay(signal?: AbortSignal): Promise<PhotoOfTheDay | null> {
  try {
    return await apiFetch<PhotoOfTheDay>('/photo-of-the-day/today/', {
      auth: 'optional',
      editioned: true,
      signal,
    });
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export function getPhotoArchive(page = 1, signal?: AbortSignal): Promise<Paginated<PhotoOfTheDay>> {
  return apiFetch('/photo-of-the-day/', {
    editioned: true,
    signal,
    query: { page },
  });
}

export async function getPhotoById(id: number, signal?: AbortSignal): Promise<PhotoOfTheDay | null> {
  try {
    return await apiFetch<PhotoOfTheDay>(`/photo-of-the-day/${id}/`, {
      auth: 'optional',
      editioned: true,
      signal,
    });
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export function setPhotoLiked(id: number, liked: boolean): Promise<{ liked: boolean; like_count: number }> {
  return apiFetch(`/photo-of-the-day/${id}/like/`, {
    method: liked ? 'POST' : 'DELETE',
    auth: 'required',
  });
}

export function getPhotoComments(id: number, signal?: AbortSignal): Promise<PhotoComment[]> {
  return apiFetch(`/photo-of-the-day/${id}/comments/`, { signal });
}

export function postPhotoComment(id: number, body: string): Promise<PhotoComment> {
  return apiFetch(`/photo-of-the-day/${id}/comments/`, {
    method: 'POST',
    auth: 'required',
    body: { body },
  });
}
