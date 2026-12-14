import { apiFetch } from '@/api/client';
import type { Paginated } from '@/types/api';
import type { Note, NotePayload } from './types';

/** GET /notes/ — the signed-in reader's own notes, newest edited first. */
export function listNotes(params: { page?: number; date?: string; signal?: AbortSignal } = {}): Promise<Paginated<Note>> {
  return apiFetch('/notes/', {
    auth: 'required',
    query: { page: params.page, date: params.date },
    signal: params.signal,
  });
}

export function getNote(id: number, signal?: AbortSignal): Promise<Note> {
  return apiFetch(`/notes/${id}/`, { auth: 'required', signal });
}

export function createNote(payload: NotePayload): Promise<Note> {
  return apiFetch('/notes/', { method: 'POST', body: payload, auth: 'required' });
}

export function updateNote(id: number, payload: NotePayload): Promise<Note> {
  return apiFetch(`/notes/${id}/`, { method: 'PATCH', body: payload, auth: 'required' });
}

export function deleteNote(id: number): Promise<void> {
  return apiFetch(`/notes/${id}/`, { method: 'DELETE', auth: 'required' });
}
