'use client';

import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SmartImage } from './SmartImage';

interface HoverVideoMediaProps {
  imageSrc?: string;
  videoSrc?: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  imgClassName?: string;
  loading?: 'lazy' | 'eager';
  /** Controlled hover state from a parent card/button if desired */
  active?: boolean;
  /** Playback speed for slow cinematic hover preview (default 0.6x) */
  playbackRate?: number;
  /** Show a subtle play indicator while paused when a video is paired */
  showIndicator?: boolean;
}

export function HoverVideoMedia({
  imageSrc,
  videoSrc,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  loading = 'lazy',
  active,
  playbackRate = 0.6,
  showIndicator = true,
}: HoverVideoMediaProps) {
  const [selfHovered, setSelfHovered] = useState(false);
  const [shouldMountVideo, setShouldMountVideo] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const hasVideo = Boolean(videoSrc && videoSrc.trim() && !videoFailed);
  const isHovered = active !== undefined ? active : selfHovered;

  useEffect(() => {
    setVideoFailed(false);
    setIsPlaying(false);
    setShouldMountVideo(false);
  }, [videoSrc]);

  useEffect(() => {
    if (!hasVideo) return;
    if (isHovered && !shouldMountVideo) {
      setShouldMountVideo(true);
    }
  }, [hasVideo, isHovered, shouldMountVideo]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !hasVideo || !shouldMountVideo) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (isHovered && !prefersReducedMotion) {
      video.playbackRate = playbackRate;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Ignore autoplay interruption when pointer leaves quickly.
        });
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [hasVideo, isHovered, playbackRate, shouldMountVideo]);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: 'var(--bg-subtle)' }}
      onMouseEnter={active === undefined ? () => setSelfHovered(true) : undefined}
      onMouseLeave={active === undefined ? () => setSelfHovered(false) : undefined}
    >
      <SmartImage
        src={imageSrc}
        alt={alt}
        fallbackTitle={fallbackTitle}
        loading={loading}
        className="h-full w-full"
        imgClassName={imgClassName}
      />

      {hasVideo && shouldMountVideo && (
        <video
          ref={videoRef}
          src={videoSrc}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          onLoadedMetadata={(e) => {
            e.currentTarget.playbackRate = playbackRate;
          }}
          onPlaying={() => {
            if (isHovered) setIsPlaying(true);
          }}
          onPause={() => setIsPlaying(false)}
          onError={() => {
            setVideoFailed(true);
            setIsPlaying(false);
          }}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${
            isHovered && isPlaying ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {hasVideo && showIndicator && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-3 left-3 inline-flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-sm transition-opacity duration-300 ${
            isHovered && isPlaying ? 'opacity-0' : 'opacity-85'
          }`}
          style={{
            backgroundColor: 'rgba(9, 9, 11, 0.65)',
            borderColor: 'rgba(255, 255, 255, 0.18)',
            color: '#ffffff',
          }}
        >
          <Play className="ml-0.5 h-3 w-3 fill-current" />
        </span>
      )}
    </div>
  );
}
