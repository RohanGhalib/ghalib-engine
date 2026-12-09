import React from 'react';
import type { SiteMeta } from '../../types';

interface AboutBioBlockProps {
  siteMeta?: SiteMeta | null;
}

export const AboutBioBlock: React.FC<AboutBioBlockProps> = ({ siteMeta }) => {
  const bio =
    siteMeta?.bio ||
    'I am a developer and designer from Bahawalpur. 18. I build things for a living and think too much as a hobby.';

  return (
    <section className="mt-4 px-4 sm:px-6 animate-fade-in-up">
      <p className="whitespace-pre-line text-sm sm:text-base leading-relaxed text-[#d4d4d4]">
        {bio}
      </p>
    </section>
  );
};
