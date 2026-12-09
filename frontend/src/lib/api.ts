import type {
  Article,
  Book,
  ContributionCalendar,
  PageData,
  Photo,
  Project,
  SiteMeta,
  SpotifyTrack,
} from '../types';

const cache = new Map<string, Promise<any>>();

async function fetchJson<T>(url: string, useCache = true): Promise<T> {
  if (useCache && cache.has(url)) {
    return cache.get(url) as Promise<T>;
  }

  const promise = fetch(url).then(async (res) => {
    if (!res.ok) {
      cache.delete(url);
      throw new Error(`Request failed: ${res.status}`);
    }
    return res.json() as Promise<T>;
  });

  if (useCache) {
    cache.set(url, promise);
  }
  return promise;
}

export const api = {
  getSiteMeta: () => fetchJson<SiteMeta>('/api/site-meta'),
  getPage: (slug: string) => fetchJson<PageData>(`/api/pages/${slug}`),
  getProjects: () => fetchJson<Project[]>('/api/projects'),
  getProject: (id: string) => fetchJson<Project>(`/api/projects/${id}`),
  getArticles: () => fetchJson<Article[]>('/api/articles'),
  getArticle: (id: string) => fetchJson<Article>(`/api/articles/${id}`, false),
  unlockArticle: async (id: string, password: string): Promise<Article> => {
    const res = await fetch(`/api/articles/${id}/unlock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      throw new Error('Incorrect password');
    }
    return res.json();
  },
  getBooks: () => fetchJson<Book[]>('/api/books'),
  getPhotos: () => fetchJson<Photo[]>('/api/photos'),
  getContributions: () => fetchJson<ContributionCalendar>('/api/contributions'),
  getNowPlaying: () => fetchJson<SpotifyTrack>('/api/now-playing', false),
};
