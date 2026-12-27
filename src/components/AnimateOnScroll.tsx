'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export type ScrollAnimation =
  | 'fade-up'
  | 'fade-in'
  | 'fade-left'
  | 'fade-right'
  | 'zoom-in';

interface AnimateOnScrollProps {
  children: ReactNode;
  animation?: ScrollAnimation;
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
  /** Offset margin or threshold; defaults work smoothly across desktop and mobile. */
  threshold?: number;
}

export function AnimateOnScroll({
  children,
  animation = 'fade-up',
  delay = 0,
  duration = 550,
  className = '',
  once = true,
  threshold = 0.05,
}: AnimateOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible && once) return;
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          if (once) observer.unobserve(el);
        } else if (!once) {
          setVisible(false);
        }
      },
      {
        threshold,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [once, threshold, visible]);

  return (
    <div
      ref={ref}
      className={`aos-item aos-${animation} ${visible ? 'aos-visible' : ''} ${className}`.trim()}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
