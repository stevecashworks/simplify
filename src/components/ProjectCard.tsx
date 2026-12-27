'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { Project } from '../types';
import { HoverVideoMedia } from './HoverVideoMedia';

interface ProjectCardProps {
  project: Project;
  wide?: boolean;
}

export function ProjectCard({ project, wide = false }: ProjectCardProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <Link
      href={`/work/${project.slug}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      className={`group flex h-full flex-col overflow-hidden rounded-xl border transition-colors ${
        wide ? 'md:col-span-2 md:grid md:grid-cols-12' : ''
      }`}
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div
        className={`relative overflow-hidden ${
          wide ? 'aspect-[16/10] md:col-span-7 md:aspect-auto md:min-h-[360px]' : 'aspect-[4/3]'
        }`}
      >
        <HoverVideoMedia
          imageSrc={project.coverImage}
          videoSrc={project.coverVideo}
          alt={project.coverAlt || project.title}
          fallbackTitle={project.title}
          active={hovered}
          playbackRate={0.6}
          className="h-full w-full"
          imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>

      <div
        className={`flex flex-1 flex-col justify-between p-6 sm:p-7 ${
          wide ? 'md:col-span-5 md:p-9' : ''
        }`}
      >
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            {project.category}
          </p>
          <h3
            className={`mt-2.5 font-display font-semibold tracking-tight leading-snug ${
              wide ? 'text-2xl sm:text-[1.7rem]' : 'text-xl'
            }`}
            style={{ color: 'var(--text-primary)' }}
          >
            {project.title}
          </h3>
          <p
            className="mt-3 text-sm leading-relaxed line-clamp-3"
            style={{ color: 'var(--text-secondary)' }}
          >
            {project.shortDescription}
          </p>
        </div>

        <div
          className="mt-6 flex items-center justify-between border-t pt-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span
            className="inline-flex items-center gap-1.5 text-sm font-medium transition-colors"
            style={{ color: 'var(--accent-text)' }}
          >
            Explore Project
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
          {project.technologies.length > 0 && (
            <span className="truncate pl-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              {project.technologies.slice(0, 2).join(' · ')}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
