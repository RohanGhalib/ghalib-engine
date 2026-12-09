import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ArrowUpRight, Code2 } from 'lucide-react';
import { useLoading } from '../context/LoadingContext';
import { api } from '../lib/api';
import type { Project } from '../types';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [notFound, setNotFound] = useState(false);
  const { startLoading, stopLoading } = useLoading();

  useEffect(() => {
    if (!id) return;
    let active = true;
    startLoading();
    setNotFound(false);

    api
      .getProject(id)
      .then((p) => {
        if (!active) return;
        setProject(p);
        document.title = `${p.title} — Rohan Ghalib`;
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

  if (notFound) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#71717a] hover:text-white mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Projects</span>
        </Link>
        <p className="font-mono text-sm text-[#71717a]">Project not found.</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-5">
        <div className="h-8 w-1/2 rounded image-shimmer" />
        <div className="h-24 w-full rounded-xl image-shimmer" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 animate-fade-in-up">
      <div className="mb-8">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-[#71717a] hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Projects</span>
        </Link>
      </div>

      <header className="pb-6 mb-8 border-b border-white/[0.06]">
        <div className="font-mono text-xs uppercase tracking-widest text-[#6366f1]/80 mb-2">
          Project
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {project.title}
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#d4d4d4]/85 leading-relaxed">
          {project.description}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {project.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {project.url && project.url !== '#' && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-950 px-3 py-1.5 text-xs text-white hover:border-[#6366f1]/50 transition-colors"
            >
              <span>Visit site</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#71717a]" />
            </a>
          )}
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-zinc-950 px-3 py-1.5 text-xs text-[#d4d4d4] hover:text-white transition-colors"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Source</span>
            </a>
          )}
        </div>
      </header>

      {project.content_html && (
        <div
          className="prose-mono"
          dangerouslySetInnerHTML={{ __html: project.content_html }}
        />
      )}
    </div>
  );
};
