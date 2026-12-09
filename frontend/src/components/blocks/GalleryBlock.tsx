import React, { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import type { Photo } from '../../types';

interface GalleryBlockProps {
  heading?: string;
}

export const GalleryBlock: React.FC<GalleryBlockProps> = ({ heading = 'Photos' }) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    api
      .getPhotos()
      .then((data) => setPhotos(data))
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="mt-8 px-4 sm:px-6 animate-fade-in-up">
      <div className="flex items-baseline justify-between mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {heading}
        </h1>
        <span className="font-mono text-xs text-[#71717a] tabular-nums">
          {photos.length} frames
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[4/3] rounded-xl image-shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 stagger">
          {photos.map((ph) => {
            const isLoaded = !!loadedMap[ph.src];
            return (
              <figure
                key={ph.src}
                className="group overflow-hidden rounded-xl border border-white/[0.06] bg-zinc-950"
              >
                <div className="aspect-[4/3] w-full image-shimmer">
                  <img
                    src={ph.src}
                    alt={ph.title}
                    loading="lazy"
                    onLoad={() => setLoadedMap((m) => ({ ...m, [ph.src]: true }))}
                    className={`h-full w-full object-cover transition-all duration-700 ease-out group-hover:scale-[1.02] ${
                      isLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
                <figcaption className="px-3.5 py-2.5 flex items-center justify-between border-t border-white/[0.06]">
                  <span className="text-xs text-[#d4d4d4] truncate">{ph.title}</span>
                  {ph.tags && ph.tags[0] && (
                    <span className="font-mono text-[10px] text-[#71717a]">
                      #{ph.tags[0]}
                    </span>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </section>
  );
};
