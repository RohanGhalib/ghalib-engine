import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import type { ContributionCalendar } from '../../types';

function cellColor(count: number, maxCount: number): string {
  if (count <= 0) return 'rgba(255, 255, 255, 0.04)';
  const ratio = count / Math.max(1, maxCount);
  if (ratio < 0.25) return 'rgba(99, 102, 241, 0.30)';
  if (ratio < 0.5) return 'rgba(99, 102, 241, 0.55)';
  if (ratio < 0.75) return 'rgba(14, 165, 233, 0.72)';
  return '#0ea5e9';
}

export const GithubContributionsBlock: React.FC = () => {
  const [data, setData] = useState<ContributionCalendar | null>(null);
  const [loading, setLoading] = useState(true);
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null);

  useEffect(() => {
    api
      .getContributions()
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <section className="mt-8 px-4 sm:px-6">
        <div className="flex items-center justify-between mb-3">
          <div className="h-4 w-32 rounded image-shimmer" />
          <div className="h-3 w-24 rounded image-shimmer" />
        </div>
        <div className="h-[102px] w-full rounded-lg image-shimmer" />
      </section>
    );
  }

  if (!data || !data.weeks.length) return null;

  const maxCount = Math.max(
    1,
    ...data.weeks.flatMap((w) => w.map((d) => d.count))
  );

  return (
    <section className="mt-8 px-4 sm:px-6 animate-fade-in-up">
      <div className="flex items-baseline justify-between mb-2.5">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-sm font-medium text-[#e4e4e7] tabular-nums">
            {data.total.toLocaleString()}
          </span>
          <span className="text-xs text-[#71717a]">contributions</span>
        </div>
        <span className="font-mono text-[11px] text-[#71717a]">
          {hovered ? `${hovered.count} on ${hovered.date}` : `@${data.username}`}
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${data.weeks.length * 15} 102`}
          className="w-full h-auto block"
          role="img"
          aria-label="GitHub contribution heatmap"
        >
          {data.weeks.map((week, wi) =>
            week.map((day, di) => (
              <rect
                key={day.date}
                x={wi * 15}
                y={di * 15}
                width={12}
                height={12}
                rx={2}
                fill={cellColor(day.count, maxCount)}
                onMouseEnter={() => setHovered(day)}
                onMouseLeave={() => setHovered(null)}
                className="transition-opacity duration-150 hover:opacity-80"
              />
            ))
          )}
        </svg>
      </div>
    </section>
  );
};
