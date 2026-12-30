'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { StudyPlate, VIDEO_SRC, getFrameSrc } from '@/lib/scrub';
import { STUDY_PLATE_IMAGES } from '@/lib/studyAssets';

export type LightboxState =
  | { type: 'film' }
  | { type: 'plate'; plate: StudyPlate }
  | null;

interface FilmLightboxModalProps {
  state: LightboxState;
  onClose: () => void;
}

export default function FilmLightboxModal({
  state,
  onClose,
}: FilmLightboxModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!state) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [state, onClose]);

  if (!state) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        state.type === 'film' ? 'Full 24fps film screening' : state.plate.title
      }
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      style={{ backgroundColor: 'var(--modal-backdrop)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="relative w-full max-w-5xl rounded-none border border-[var(--border-strong)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-0.5">
            <h2 className="font-serif text-lg sm:text-xl font-normal tracking-[-0.01em] text-[var(--fg)] truncate">
              {state.type === 'film'
                ? 'Nocturne — Full 24fps Master Sequence'
                : state.plate.title}
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-muted)] truncate tabular-nums">
              {state.type === 'film'
                ? '1280 × 720 · 24 fps · 00:06:00 · Monochrome Chiaroscuro'
                : `${state.plate.chapter} · ${state.plate.optics} · ${state.plate.timecode}`}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-[var(--border-strong)] bg-transparent text-[var(--fg)] transition-colors duration-150 hover:border-[var(--fg)] hover:bg-[var(--bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative aspect-video w-full bg-black">
          {state.type === 'film' ? (
            <video
              src={VIDEO_SRC}
              poster={getFrameSrc(0)}
              controls
              autoPlay
              loop
              playsInline
              className="h-full w-full object-contain"
            />
          ) : (
            <Image
              src={STUDY_PLATE_IMAGES[state.plate.id] ?? getFrameSrc(state.plate.frameIndex)}
              alt={state.plate.title}
              fill
              sizes="(max-width: 1024px) 100vw, 1024px"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
          )}
        </div>

        {state.type === 'plate' && (
          <div className="border-t border-[var(--border)] px-5 py-4 sm:px-6">
            <p className="font-serif italic text-[15px] text-[var(--fg-secondary)] leading-relaxed">
              {state.plate.lightingNote}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
