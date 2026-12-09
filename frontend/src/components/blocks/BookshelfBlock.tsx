import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import type { Book } from '../../types';

interface BookshelfBlockProps {
  heading?: string;
  limit?: number;
}

export const BookshelfBlock: React.FC<BookshelfBlockProps> = ({
  heading = 'Bookshelf',
  limit,
}) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');

  useEffect(() => {
    api
      .getBooks()
      .then((data) => setBooks(limit ? data.slice(0, limit) : data))
      .catch(() => setBooks([]))
      .finally(() => setLoading(false));
  }, [limit]);

  const categories = [
    'All',
    ...Array.from(new Set(books.map((b) => b.category).filter(Boolean) as string[])),
  ];

  const visible =
    category === 'All' ? books : books.filter((b) => b.category === category);

  return (
    <section className="mt-8 px-4 sm:px-6 animate-fade-in-up">
      <div className="flex items-baseline justify-between mb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {heading}
        </h1>
        <span className="font-mono text-xs text-[#71717a] tabular-nums">
          {visible.length} books
        </span>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`chip cursor-pointer ${
                category === cat ? '!border-[#6366f1]/60 !text-[#6366f1]' : ''
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl image-shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 stagger">
          {visible.map((b) => (
            <div
              key={b.id}
              className="rounded-xl border border-white/[0.06] bg-zinc-950/60 p-4 hover:border-white/[0.12] transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#6366f1]/80">
                    {b.category || 'Reading'}
                  </span>
                  {b.status && (
                    <span className="font-mono text-[10px] text-[#71717a]">
                      {b.status}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-white leading-snug">
                  {b.title}
                </h3>
                <p className="text-xs text-[#71717a] mt-0.5">{b.author}</p>
              </div>
              {b.quote && (
                <p className="text-xs text-[#d4d4d4]/75 italic mt-3 pt-3 border-t border-white/[0.06] line-clamp-2">
                  "{b.quote}"
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
