import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { api } from '../../lib/api';
import type { Project } from '../../types';

interface ProjectGridBlockProps {
  heading?: string;
  limit?: number;
  viewAllUrl?: string;
  showFilters?: boolean;
}

function deterministicSparkline(seed: string): string {
  const pts: string[] = [];
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 997;
  for (let i = 0; i < 12; i++) {
    h = (h * 73 + 17) % 100;
    const x = i * (72 / 11);
    const y = 14 - (h / 100) * 11;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

export const ProjectGridBlock: React.FC<ProjectGridBlockProps> = ({
  heading = 'Projects',
  limit,
  viewAllUrl,
  showFilters = false,
}) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTag, setActiveTag] = useState<string>('All');

  useEffect(() => {
    api
      .getProjects()
      .then((data) => setProjects(limit ? data.slice(0, limit) : data))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [limit]);

  const allTags = ['All', ...Array.from(new Set(projects.flatMap((p) => p.tags)))];
  const visible =
    activeTag === 'All'
      ? projects
      : projects.filter((p) => p.tags.includes(activeTag));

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

      {showFilters && allTags.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-5">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`chip cursor-pointer ${
                activeTag === tag ? '!border-[#6366f1]/60 !text-[#6366f1]' : ''
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg image-shimmer" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] stagger">
          {visible.map((p) => (
            <Link
              key={p.id}
              to={`/projects/${p.id}`}
              className="group block py-5 -mx-3 px-3 rounded-lg hover:bg-white/[0.02] transition-colors"
            >
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-base sm:text-lg font-semibold leading-snug text-white hover-sweep-line">
                  {p.title}
                </span>
                {p.url && p.url !== '#' && (
                  <span className="font-mono text-[11px] text-[#71717a] shrink-0">
                    {p.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </span>
                )}
              </div>

              <p className="mt-1 text-sm leading-relaxed text-[#d4d4d4]/80 line-clamp-2">
                {p.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-4">
                <span className="font-mono text-[11px] text-[#71717a]">
                  {p.tags.join(' · ')}
                </span>
                <svg
                  width="72"
                  height="16"
                  viewBox="0 0 72 16"
                  className="shrink-0 text-[#6366f1]/60"
                  aria-hidden="true"
                >
                  <polyline
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={deterministicSparkline(p.id)}
                  />
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
};
