import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { Lock, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import type { Article, Book, Project } from '../types';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

type FilterType = 'all' | 'article' | 'project' | 'book';

export const SearchDialog: React.FC<SearchDialogProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [articles, setArticles] = useState<Article[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;
    Promise.all([api.getArticles(), api.getProjects(), api.getBooks()])
      .then(([a, p, b]) => {
        setArticles(a);
        setProjects(p);
        setBooks(b);
        setLoaded(true);
      })
      .catch(() => setLoaded(true));
  }, [open, loaded]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items: Array<{
      type: 'article' | 'project' | 'book';
      id: string;
      title: string;
      subtitle: string;
      path: string;
      locked?: boolean;
    }> = [];

    if (filter === 'all' || filter === 'article') {
      articles.forEach((a) => {
        if (!q || a.title.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)) {
          items.push({
            type: 'article',
            id: a.id,
            title: a.title,
            subtitle: a.description,
            path: `/writing/${a.id}`,
            locked: a.is_locked,
          });
        }
      });
    }

    if (filter === 'all' || filter === 'project') {
      projects.forEach((p) => {
        if (!q || p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)) {
          items.push({
            type: 'project',
            id: p.id,
            title: p.title,
            subtitle: p.description,
            path: `/projects/${p.id}`,
          });
        }
      });
    }

    if (filter === 'all' || filter === 'book') {
      books.forEach((b) => {
        if (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)) {
          items.push({
            type: 'book',
            id: b.id,
            title: b.title,
            subtitle: b.author,
            path: '/bookshelf',
          });
        }
      });
    }

    return items.slice(0, 12);
  }, [query, filter, articles, projects, books]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/80 backdrop-blur-sm pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-white/[0.08] bg-[#09090b] shadow-2xl overflow-hidden animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Input bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.06]">
          <Search className="w-4 h-4 text-[#71717a]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search writing, projects, books..."
            className="flex-1 bg-transparent text-sm text-white placeholder-[#71717a] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[#71717a] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Type filter chips */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06] text-[10px] font-mono uppercase tracking-wider">
          {([
            ['all', 'All', articles.length + projects.length + books.length],
            ['article', 'Post', articles.length],
            ['project', 'Project', projects.length],
            ['book', 'Book', books.length],
          ] as const).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                filter === key
                  ? 'border-[#6366f1]/60 bg-[#6366f1]/10 text-[#6366f1]'
                  : 'border-white/[0.08] bg-[#18181b] text-[#71717a] hover:text-white'
              }`}
            >
              {label} {loaded ? count : ''}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.04]">
          {!loaded ? (
            <div className="p-4 space-y-2">
              <div className="h-10 rounded image-shimmer" />
              <div className="h-10 rounded image-shimmer" />
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#71717a] font-mono">
              No matching entries.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={`${item.type}-${item.id}`}
                type="button"
                onClick={() => {
                  navigate(item.path);
                  onClose();
                }}
                className="w-full text-left px-4 py-3 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white truncate">{item.title}</span>
                    {item.locked && <Lock className="w-3 h-3 text-[#6366f1] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#71717a] truncate mt-0.5">{item.subtitle}</p>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#6366f1]/80 shrink-0">
                  {item.type}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
