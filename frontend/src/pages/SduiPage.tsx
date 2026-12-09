import React, { useEffect, useState } from 'react';
import { BlockRenderer } from '../components/BlockRenderer';
import { useLoading } from '../context/LoadingContext';
import { api } from '../lib/api';
import type { PageData, SiteMeta } from '../types';

interface SduiPageProps {
  slug: string;
  siteMeta?: SiteMeta | null;
}

export const SduiPage: React.FC<SduiPageProps> = ({ slug, siteMeta }) => {
  const [pageData, setPageData] = useState<PageData | null>(null);
  const [error, setError] = useState(false);
  const { startLoading, stopLoading } = useLoading();

  useEffect(() => {
    let active = true;
    startLoading();
    setError(false);

    api
      .getPage(slug)
      .then((data) => {
        if (!active) return;
        setPageData(data);
        if (data.meta?.title) {
          document.title = data.meta.title;
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) stopLoading();
      });

    return () => {
      active = false;
    };
  }, [slug, startLoading, stopLoading]);

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <p className="font-mono text-xs text-[#71717a]">404 — Page not found.</p>
      </div>
    );
  }

  if (!pageData) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 space-y-6">
        <div className="aspect-[3/1] w-full rounded-xl image-shimmer" />
        <div className="h-20 w-full rounded-lg image-shimmer" />
        <div className="h-40 w-full rounded-lg image-shimmer" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
      <BlockRenderer blocks={pageData.blocks} siteMeta={siteMeta} />
    </div>
  );
};
