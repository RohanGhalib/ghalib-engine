import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Lock, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { formatPublishedDate } from '../../lib/format';
import type { Article } from '../../types';

interface ArticleListBlockProps {
  heading?: string;
  limit?: number;
  viewAllUrl?: string;
  showSearch?: boolean;
}

function estimateReadTime(md: string): string {
  const words = md.trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}

export const ArticleListBlock: React.FC<ArticleListBlockProps> = ({
  heading = 'Writing',
  limit,
  viewAllUrl,
  showSearch = false,
}) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  useEffect(() => {
    api
      .getArticles()
      .then((data) => setArticles(limit ? data.slice(0, limit) : data))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, [limit]);

  const tags = useMemo(
    () => ['all', ...Array.from(new Set(articles.flatMap((a) => a.tags || [])))],
    [articles]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q);
      const matchesTag =
        selectedTag === 'all' || (a.tags || []).includes(selectedTag);
      return matchesQuery && matchesTag;
    });
  }, [articles, query, selectedTag]);

  return (
    <section className="mt-12 px-4 sm:px-6 animate-fade-in-up">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-[#71717a]">
          {heading}
        </h2>
        {viewAllUrl && (
          <Link
            to={viewAllUrl}
            className="font-mono text-xs text-[#71717a] hover:text-white transition-colors inline-flex items-center gap-1"
          >
            <span>all</span>
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        )}
      </div>

      {showSearch && (
        <div className="mb-6 space-y-3">
          <div className="flex items-center gap-2 border-b border-white/[0.1] focus-within:border-[#6366f1]/50 pb-2 transition-colors">
            <Search className="w-4 h-4 text-[#71717a]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search writing..."
              className="w-full bg-transparent text-sm text-white placeholder-[#71717a] focus:outline-none"
            />
          </div>
          {tags.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTag(t)}
                  className={`font-mono text-[10px] px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                    selectedTag === t
                      ? 'border-[#6366f1]/50 text-[#6366f1] bg-[#6366f1]/10'
                      : 'border-white/[0.08] text-[#71717a] hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'all' : `#${t}`}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg image-shimmer" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-8 text-sm text-[#71717a] font-mono">No posts found.</p>
      ) : (
        <div className="divide-y divide-white/[0.06] stagger">
          {filtered.map((a) => {
            const dateStr = formatPublishedDate(a.published_at);

            return (
              <Link
                key={a.id}
                to={`/writing/${a.id}`}
                className="group block py-5 -mx-3 px-3 rounded-lg hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-base sm:text-lg font-semibold leading-snug text-white hover-sweep-line">
                    {a.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {a.is_locked && (
                      <Lock className="w-3.5 h-3.5 text-[#6366f1]" aria-label="Password protected" />
                    )}
                    <span className="font-mono text-[11px] text-[#71717a] tabular-nums">
                      {dateStr}
                    </span>
                  </div>
                </div>

                <p className="mt-1 text-sm leading-relaxed text-[#d4d4d4]/80 line-clamp-2">
                  {a.description}
                </p>

                <div className="mt-2 flex items-center gap-3">
                  {!a.is_locked && a.content_markdown && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717a]/70">
                      {estimateReadTime(a.content_markdown)}
                    </span>
                  )}
                  {(a.tags || []).map((t) => (
                    <span key={t} className="font-mono text-[10px] text-[#6366f1]/80">
                      #{t}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
