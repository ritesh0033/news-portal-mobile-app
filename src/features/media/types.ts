// Mirrors backend/media_content/serializers.py (same field names as frontend/src/features/media/types.ts).
import type { AuthorSummary } from '@/features/news/types';
import type { Edition } from '@/lib/edition';

export type MediaType = 'podcast' | 'radio' | 'tv' | 'video';

export interface MediaListItem {
  id: number;
  type: MediaType;
  title: string;
  title_np: string;
  edition: Edition;
  thumbnail: string | null;
  duration: number | null;
  published_at: string;
}

export interface MediaDetail extends MediaListItem {
  file_url: string | null;
  stream_url: string | null;
  created_at: string;
  updated_at: string;
}

/** PhotoOfTheDaySerializer — image, location, publish time, likes, comments. */
export interface PhotoOfTheDay {
  id: number;
  edition: Edition;
  image: string;
  location: string;
  location_np: string;
  published_at: string;
  like_count: number;
  comment_count: number;
  liked: boolean;
}

export interface PhotoComment {
  id: number;
  photo: number;
  user: AuthorSummary;
  body: string;
  created_at: string;
}
