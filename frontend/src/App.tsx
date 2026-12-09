import { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { Disc } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { SearchDialog } from './components/SearchDialog';
import { SduiPage } from './pages/SduiPage';
import { api } from './lib/api';
import type { SiteMeta, SpotifyTrack } from './types';

const ArticleDetailPage = lazy(() =>
  import('./pages/ArticleDetailPage').then((m) => ({ default: m.ArticleDetailPage }))
);
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage }))
);

const RouteFallback = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 space-y-4">
    <div className="h-8 w-1/2 rounded image-shimmer" />
    <div className="h-48 w-full rounded-xl image-shimmer" />
  </div>
);

export function App() {
  const [siteMeta, setSiteMeta] = useState<SiteMeta | null>(null);
  const [spotify, setSpotify] = useState<SpotifyTrack | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    api.getSiteMeta().then(setSiteMeta).catch(() => {});
  }, []);

  useEffect(() => {
    const loadSpotify = () => api.getNowPlaying().then(setSpotify).catch(() => {});
    loadSpotify();
    const id = window.setInterval(loadSpotify, 20000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-black text-[#d4d4d4] flex flex-col">
        <Navbar siteMeta={siteMeta} onOpenSearch={() => setSearchOpen(true)} />
        <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

        <main className="flex-1">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<SduiPage slug="home" siteMeta={siteMeta} />} />
              <Route path="/projects" element={<SduiPage slug="projects" siteMeta={siteMeta} />} />
              <Route path="/projects/:id" element={<ProjectDetailPage />} />
              <Route path="/writing" element={<SduiPage slug="articles" siteMeta={siteMeta} />} />
              <Route path="/writing/:id" element={<ArticleDetailPage />} />
              <Route path="/articles" element={<Navigate to="/writing" replace />} />
              <Route path="/bookshelf" element={<SduiPage slug="bookshelf" siteMeta={siteMeta} />} />
              <Route path="/gallery" element={<SduiPage slug="design" siteMeta={siteMeta} />} />
              <Route path="/design" element={<Navigate to="/gallery" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#71717a]">
          <span>© {new Date().getFullYear()} {siteMeta?.name || 'Rohan Ghalib'}</span>
          {spotify?.title ? (
            <a
              href={spotify.songUrl || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[#71717a] hover:text-white transition-colors"
            >
              <Disc
                className={`w-3.5 h-3.5 text-[#6366f1] ${spotify.isPlaying ? 'animate-spin' : ''}`}
                style={{ animationDuration: '4s' }}
              />
              <span className="truncate max-w-[240px]">
                {spotify.title} — {spotify.artist}
              </span>
            </a>
          ) : (
            <span>Bahawalpur, PK</span>
          )}
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;
