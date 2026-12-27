'use client';

import { AlertCircle, Check, X } from 'lucide-react';
import type { UploadProgressState } from '../lib/cloudinary';
import { formatBytes } from '../lib/seo';

interface UploadProgressRingProps {
  progress: UploadProgressState;
  onDismiss?: () => void;
}

const SIZE = 68;
const STROKE = 5;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function UploadProgressRing({ progress, onDismiss }: UploadProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress.percent)));
  const isError = progress.stage === 'error';
  const isDone = progress.stage === 'done';
  const dashOffset = CIRCUMFERENCE * (1 - clamped / 100);

  const ringColor = isError
    ? 'var(--danger)'
    : isDone
      ? '#10b981'
      : 'var(--accent)';

  const borderColor = isError ? 'var(--danger)' : 'var(--border-strong)';

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-4 rounded-xl border p-4 transition-colors"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor,
      }}
    >
      <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth={STROKE}
          />
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={ringColor}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={isError ? 0 : dashOffset}
            style={{
              transition: 'stroke-dashoffset 180ms ease-out, stroke 200ms ease',
            }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center">
          {isDone ? (
            <Check className="h-6 w-6" style={{ color: '#10b981' }} aria-hidden="true" />
          ) : isError ? (
            <AlertCircle className="h-6 w-6" style={{ color: 'var(--danger)' }} aria-hidden="true" />
          ) : (
            <span
              className="font-mono text-sm font-semibold tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            >
              {clamped}%
            </span>
          )}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {progress.fileName}
            </p>
            <p
              className="mt-0.5 text-xs font-medium"
              style={{ color: isError ? 'var(--danger)' : isDone ? '#10b981' : 'var(--accent-text)' }}
            >
              {isError ? 'Upload failed' : progress.label}
            </p>
          </div>

          {onDismiss && (isDone || isError) && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss upload status"
              className="shrink-0 rounded p-1 opacity-70 transition-opacity hover:opacity-100"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {isError && progress.error && (
          <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {progress.error}
          </p>
        )}

        {!isError && !isDone && (
          <p className="mt-1 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
            {progress.stage === 'uploading' &&
            typeof progress.loadedBytes === 'number' &&
            typeof progress.totalBytes === 'number' &&
            progress.totalBytes > 0
              ? `${formatBytes(progress.loadedBytes)} of ${formatBytes(progress.totalBytes)}`
              : progress.stage === 'validating'
                ? 'Step 1 of 4 · Checking file type and size'
                : progress.stage === 'signing'
                  ? 'Step 2 of 4 · Getting signed upload token'
                  : progress.stage === 'saving'
                    ? 'Step 4 of 4 · Saving Cloudinary link to MongoDB'
                    : 'Uploading...'}
          </p>
        )}

        {isDone && (
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            Stored on Cloudinary · Link saved in MongoDB
          </p>
        )}
      </div>
    </div>
  );
}
