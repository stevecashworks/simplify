'use client';

import { useEffect, useState } from 'react';

interface TypingGradientHeadlineProps {
  text: string;
  className?: string;
  baseSpeedMs?: number;
  deleteSpeedMs?: number;
  pauseAfterTypeMs?: number;
  pauseAfterDeleteMs?: number;
  startDelayMs?: number;
}

/** Deterministic staggered cadence so typing feels calm, unhurried, and subtle. */
function getStaggeredTypeDelay(char: string, index: number, baseMs: number): number {
  if (char === '.' || char === '!' || char === '?') return baseMs * 3.8;
  if (char === ',' || char === ';' || char === ':' || char === '—') return baseMs * 2.7;
  if (char === ' ') return baseMs * 1.65;
  const wave = ((index * 37) % 9) - 4; // -4..+4 gentle jitter
  return Math.max(85, baseMs + wave * 5);
}

export function TypingGradientHeadline({
  text,
  className = '',
  baseSpeedMs = 140,
  deleteSpeedMs = 62,
  pauseAfterTypeMs = 6500,
  pauseAfterDeleteMs = 1400,
  startDelayMs = 600,
}: TypingGradientHeadlineProps) {
  const [displayedCount, setDisplayedCount] = useState(() => {
    if (typeof window === 'undefined') return text.length;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? text.length : 0;
  });
  const [isPaused, setIsPaused] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    if (prefersReduced || !text) {
      setDisplayedCount(text.length);
      setIsPaused(true);
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    let count = 0;
    let deleting = false;

    setDisplayedCount(0);
    setIsPaused(true);

    const tick = () => {
      if (cancelled) return;

      if (!deleting) {
        const currentChar = text[count] || ' ';
        count += 1;
        setDisplayedCount(count);
        if (count >= text.length) {
          deleting = true;
          setIsPaused(true);
          timerId = setTimeout(tick, pauseAfterTypeMs);
        } else {
          setIsPaused(false);
          const delay = getStaggeredTypeDelay(currentChar, count, baseSpeedMs);
          timerId = setTimeout(tick, delay);
        }
      } else {
        const removedChar = text[count - 1] || ' ';
        count -= 1;
        setDisplayedCount(Math.max(0, count));
        if (count <= 0) {
          deleting = false;
          setIsPaused(true);
          timerId = setTimeout(tick, pauseAfterDeleteMs);
        } else {
          setIsPaused(false);
          const delay = removedChar === ' ' ? deleteSpeedMs * 0.7 : deleteSpeedMs;
          timerId = setTimeout(tick, delay);
        }
      }
    };

    timerId = setTimeout(tick, startDelayMs);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [text, baseSpeedMs, deleteSpeedMs, pauseAfterTypeMs, pauseAfterDeleteMs, startDelayMs]);

  const visibleText = text.slice(0, displayedCount);

  return (
    <h1 className={`relative ${className}`.trim()} aria-label={text}>
      {/* Reserves final height and line breaks to avoid layout shift while typing */}
      <span className="invisible block select-none pb-[0.06em]" aria-hidden="true">
        {text}
      </span>

      <span className="absolute inset-0 block pb-[0.06em]" aria-hidden="true">
        <span className="hero-gradient-text">{visibleText}</span>
        <span
          className={`typing-cursor ${isPaused ? 'typing-cursor-idle' : 'typing-cursor-active'}`}
        />
      </span>
    </h1>
  );
}
