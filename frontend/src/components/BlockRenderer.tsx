import React, { Suspense, lazy } from 'react';
import { HeroBlock } from './blocks/HeroBlock';
import { AboutBioBlock } from './blocks/AboutBioBlock';
import { GithubContributionsBlock } from './blocks/GithubContributionsBlock';
import type { Block, SiteMeta } from '../types';

const ProjectGridBlock = lazy(() =>
  import('./blocks/ProjectGridBlock').then((m) => ({ default: m.ProjectGridBlock }))
);
const ArticleListBlock = lazy(() =>
  import('./blocks/ArticleListBlock').then((m) => ({ default: m.ArticleListBlock }))
);
const BookshelfBlock = lazy(() =>
  import('./blocks/BookshelfBlock').then((m) => ({ default: m.BookshelfBlock }))
);
const GalleryBlock = lazy(() =>
  import('./blocks/GalleryBlock').then((m) => ({ default: m.GalleryBlock }))
);

interface BlockRendererProps {
  blocks: Block[];
  siteMeta?: SiteMeta | null;
}

const BlockFallback = () => (
  <div className="mt-10 px-4 sm:px-6 space-y-3">
    <div className="h-4 w-28 rounded image-shimmer" />
    <div className="h-24 rounded-lg image-shimmer" />
  </div>
);

export const BlockRenderer: React.FC<BlockRendererProps> = ({ blocks, siteMeta }) => {
  return (
    <div className="pb-16">
      {blocks.map((block) => {
        switch (block.type) {
          case 'hero':
            return <HeroBlock key={block.id} {...block.props} siteMeta={siteMeta} />;
          case 'about-bio':
            return <AboutBioBlock key={block.id} siteMeta={siteMeta} />;
          case 'github-contributions':
            return <GithubContributionsBlock key={block.id} />;
          case 'project-grid':
            return (
              <Suspense key={block.id} fallback={<BlockFallback />}>
                <ProjectGridBlock {...block.props} />
              </Suspense>
            );
          case 'article-list':
            return (
              <Suspense key={block.id} fallback={<BlockFallback />}>
                <ArticleListBlock {...block.props} />
              </Suspense>
            );
          case 'bookshelf-preview':
          case 'bookshelf-full':
            return (
              <Suspense key={block.id} fallback={<BlockFallback />}>
                <BookshelfBlock {...block.props} />
              </Suspense>
            );
          case 'design-gallery':
            return (
              <Suspense key={block.id} fallback={<BlockFallback />}>
                <GalleryBlock {...block.props} />
              </Suspense>
            );
          default:
            return null;
        }
      })}
    </div>
  );
};
