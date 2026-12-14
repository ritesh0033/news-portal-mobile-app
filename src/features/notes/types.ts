// Mirrors backend/notes/serializers.py — NoteSerializer.

export interface NotePayload {
  title?: string;
  body: string;
  /** AD date (`YYYY-MM-DD`) the note is pinned to on the calendar, or null. */
  date: string | null;
}

export interface Note {
  id: number;
  title: string;
  body: string;
  date: string | null;
  created_at: string;
  updated_at: string;
}
