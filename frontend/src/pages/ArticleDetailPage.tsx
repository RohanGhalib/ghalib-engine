import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Lock } from 'lucide-react';
import { useLoading } from '../context/LoadingContext';
import { api } from '../lib/api';
import { formatPublishedDate } from '../lib/format';
import type { Article } from '../types';

export const ArticleDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [password, setPassword] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const { startLoading, stopLoading } = useLoading();

  useEffect(() => {
    if (!id) return;
    let active = true;
    startLoading();
    setNotFound(false);
    setUnlockError('');

    Promise.all([api.getArticle(id), api.getArticles()])
      .then(([art, all]) => {
        if (!active) return;
        setArticle(art);
        document.title = `${art.title} — Rohan Ghalib`;
        setRelated(all.filter((a) => a.id !== id).slice(0, 3));
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) stopLoading();
      });

    return () => {
      active = false;
    };
  }, [id, startLoading, stopLoading]);

  // Extract h2/h3 headings for right-hand ToC sidebar
  const headings = useMemo(() => {
    if (!article?.content_html || article.preview_only) return [];
    const matches = Array.from(
      article.content_html.matchAll(/<(h[23])[^>]*id="([^"]+)"[^>]*>(.*?)<\/\1>/gi)
    );
    return matches.map((m) => ({
      level: m[1].toLowerCase(),
      id: m[2],
      text: m[3].replace(/<[^>]+>/g, ''),
    }));
  }, [article]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !password.trim()) return;
    setUnlocking(true);
    setUnlockError('');

    try {
      const unlocked = await api.unlockArticle(id, password.trim());
      setArticle(unlocked);
      setPassword('');
    } catch {
      setUnlockError('Incorrect password.');
    } finally {
      setUnlocking(false);
    }
  };

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <Link
          to="/writing"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#71717a] hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Writing</span>
        </Link>
        <p className="font-mono text-sm text-[#71717a]">Article not found.</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-6">
        <div className="h-8 w-2/3 rounded image-shimmer" />
        <div className="h-4 w-1/3 rounded image-shimmer" />
        <div className="h-64 w-full rounded-xl image-shimmer" />
      </div>
    );
  }

  const isLocked = article.is_locked && article.preview_only;
  const dateStr = formatPublishedDate(article.published_at);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 animate-fade-in-up">
      <div className="mb-8">
        <Link
          to="/writing"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#71717a] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Writing</span>
        </Link>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_220px] lg:gap-12">
        {/* Main prose column */}
        <article className="min-w-0">
          <header className="pb-6 mb-8 border-b border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="font-mono text-xs text-[#71717a] tabular-nums">{dateStr}</span>
              {article.is_locked && (
                <span className="chip gap-1 !text-[#6366f1] !border-[#6366f1]/40">
                  <Lock className="w-3 h-3" />
                  <span>Protected</span>
                </span>
              )}
              {(article.tags || []).map((t) => (
                <span key={t} className="chip">
                  #{t}
                </span>
              ))}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
              {article.title}
            </h1>
            {article.description && (
              <p className="mt-3 text-sm sm:text-base text-[#d4d4d4]/80 leading-relaxed">
                {article.description}
              </p>
            )}
          </header>

          {isLocked ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#09090b] p-6 sm:p-8 text-center my-6">
              <Lock className="w-5 h-5 text-[#6366f1] mx-auto mb-3" />
              <h2 className="text-base font-semibold text-white">Protected Entry</h2>
              <p className="text-xs text-[#71717a] mt-1 mb-5">
                Enter the password to unlock and read this note.
              </p>
              <form onSubmit={handleUnlock} className="max-w-xs mx-auto flex gap-2">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="flex-1 bg-black border border-white/[0.1] focus:border-[#6366f1]/60 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={unlocking}
                  className="px-4 py-2 rounded-lg bg-[#6366f1] hover:bg-[#6366f1]/90 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  {unlocking ? '...' : 'Unlock'}
                </button>
              </form>
              {unlockError && (
                <p className="font-mono text-xs text-rose-400 mt-3">{unlockError}</p>
              )}
            </div>
          ) : (
            <div
              className="prose-mono"
              dangerouslySetInnerHTML={{ __html: article.content_html }}
            />
          )}

          {/* Related writing */}
          {related.length > 0 && (
            <section className="mt-16 border-t border-white/[0.06] pt-8">
              <h2 className="font-mono text-xs uppercase tracking-widest text-[#71717a] mb-4">
                Related
              </h2>
              <div className="divide-y divide-white/[0.06]">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    to={`/writing/${r.id}`}
                    className="group block py-3.5 -mx-2 px-2 rounded hover:bg-white/[0.02] transition-colors"
                  >
                    <span className="text-sm font-medium text-white hover-sweep-line">
                      {r.title}
                    </span>
                    <p className="text-xs text-[#71717a] line-clamp-1 mt-0.5">
                      {r.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>

        {/* Right 220px ToC sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            {headings.length > 0 && (
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#71717a] mb-2.5">
                  On this page
                </div>
                <nav className="space-y-1.5 border-l border-white/[0.06] pl-3">
                  {headings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={`block text-xs text-[#71717a] hover:text-white transition-colors leading-snug ${
                        h.level === 'h3' ? 'pl-2' : ''
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
