import { apiFetch } from '@/api/client';
import type { User } from '@/features/accounts/types';
import type { Comment, CommentStatus, NewsListItem, NewsStatus } from '@/features/news/types';
import type { Edition } from '@/lib/edition';
import type { Paginated } from '@/types/api';
import type { AdminAd, AdminUserUpdate, Enquiry, UserFilters } from './types';

/**
 * Superadmin-only endpoints (IsSuperadmin in backend common/permissions.py). Nothing here
 * is edition-scoped: a superadmin manages both editions, so lists come back mixed and
 * `edition` is an optional filter, never the session's edition.
 */

/** GET /news/all/ — every article, every status. */
export function getAllArticles(params: {
  page: number;
  pageSize?: number;
  status?: NewsStatus;
  edition?: Edition;
  signal?: AbortSignal;
}): Promise<Paginated<NewsListItem>> {
  return apiFetch('/news/all/', {
    auth: 'required',
    signal: params.signal,
    query: { page: params.page, page_size: params.pageSize, status: params.status, edition: params.edition },
  });
}

/** GET /comments/ — the moderation queue (every status; the public list shows approved only). */
export function getModerationComments(params: {
  page: number;
  pageSize?: number;
  status?: CommentStatus;
  signal?: AbortSignal;
}): Promise<Paginated<Comment>> {
  return apiFetch('/comments/', {
    auth: 'required',
    signal: params.signal,
    query: { page: params.page, page_size: params.pageSize, status: params.status },
  });
}

/** PATCH /comments/{id}/ — `status` is the only writable field. */
export function moderateComment(id: number, status: CommentStatus): Promise<Comment> {
  return apiFetch(`/comments/${id}/`, { method: 'PATCH', auth: 'required', body: { status } });
}

/** GET /accounts/users/ — every account in both editions, newest first. */
export function getUsers(params: {
  page: number;
  pageSize?: number;
  filters: UserFilters;
  signal?: AbortSignal;
}): Promise<Paginated<User>> {
  const { role, edition, is_active } = params.filters;
  return apiFetch('/accounts/users/', {
    auth: 'required',
    signal: params.signal,
    query: { page: params.page, page_size: params.pageSize, role__name: role, edition, is_active },
  });
}

export function getUser(id: number, signal?: AbortSignal): Promise<User> {
  return apiFetch(`/accounts/users/${id}/`, { auth: 'required', signal });
}

/** PATCH /accounts/users/{id}/ — role, active state, reporter level, bio. */
export function updateUser(id: number, payload: AdminUserUpdate): Promise<User> {
  return apiFetch(`/accounts/users/${id}/`, { method: 'PATCH', auth: 'required', body: payload });
}

/** GET /enquiries/ — the "Contact us" inbox. */
export function getEnquiries(params: { page: number; isRead?: boolean; signal?: AbortSignal }): Promise<Paginated<Enquiry>> {
  return apiFetch('/enquiries/', { auth: 'required', signal: params.signal, query: { page: params.page, is_read: params.isRead } });
}

export function setEnquiryRead(id: number, isRead: boolean): Promise<Enquiry> {
  return apiFetch(`/enquiries/${id}/`, { method: 'PATCH', auth: 'required', body: { is_read: isRead } });
}

/** GET /ads/all/ — every advertisement, including scheduled, paused and ended. */
export function getAllAds(params: { page?: number; pageSize?: number; signal?: AbortSignal } = {}): Promise<Paginated<AdminAd>> {
  return apiFetch('/ads/all/', {
    auth: 'required',
    signal: params.signal,
    query: { page: params.page ?? 1, page_size: params.pageSize ?? 100 },
  });
}

export function deleteEnquiry(id: number): Promise<void> {
  return apiFetch(`/enquiries/${id}/`, { method: 'DELETE', auth: 'required' });
}
