export interface Block {
  id: string;
  type: string;
  props: Record<string, any>;
}

export interface PageMeta {
  title: string;
  description: string;
  ogImage?: string;
}

export interface PageData {
  theme: string;
  meta: PageMeta;
  blocks: Block[];
}

export interface Project {
  id: string;
  title: string;
  description: string;
  url: string;
  github_url?: string;
  tags: string[];
  bgClass?: string;
  accentColor?: string;
  featured?: boolean;
  order?: number;
  content_markdown?: string;
  content_html?: string;
}

export interface Article {
  id: string;
  title: string;
  description: string;
  content_markdown: string;
  content_html: string;
  published_at?: string;
  spotify_track_id?: string;
  audio_url?: string;
  is_locked?: boolean;
  preview_only?: boolean;
  tags: string[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  category?: string;
  status?: string;
  year?: string;
  rating?: number;
  quote?: string;
  notes?: string;
  coverUrl?: string;
}

export interface Photo {
  src: string;
  title: string;
  tags?: string[];
}

export interface SpotifyTrack {
  isPlaying: boolean;
  wasListening: boolean;
  title?: string;
  artist?: string;
  album?: string;
  albumImageUrl?: string;
  songUrl?: string;
  progressMs?: number;
  durationMs?: number;
  accentColor?: string;
}

export interface SiteMeta {
  name: string;
  role?: string;
  location?: string;
  avatar?: string;
  bio?: string;
  timezone?: string;
  timezoneLabel?: string;
  email?: string;
  skills: string[];
  socials: { platform: string; url: string }[];
  navigation: { label: string; path: string }[];
}

export interface ContributionDay {
  date: string;
  count: number;
}

export interface ContributionCalendar {
  username: string;
  total: number;
  weeks: ContributionDay[][];
}
