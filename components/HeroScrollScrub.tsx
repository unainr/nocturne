'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, Play } from 'lucide-react';
import {
  SEQUENCE_CHAPTERS,
  TOTAL_FRAMES,
  VIDEO_SRC,
  buildPriorityLoadOrder,
  computeCoverRect,
  findNearestReadyFrame,
  frameIndexToTimecode,
  getActiveChapterIndex,
  getFrameSrc,
  progressToFrameIndex,
} from '@/lib/scrub';

interface HeroScrollScrubProps {
  onOpenFilm: () => void;
  onJumpToStudies: () => void;
}

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export default function HeroScrollScrub({
  onOpenFilm,
  onJumpToStudies,
}: HeroScrollScrubProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  // Lightweight direct DOM refs so 60fps/120fps scrubbing triggers zero React re-renders
  const frameReadoutRef = useRef<HTMLSpanElement>(null);
  const timecodeReadoutRef = useRef<HTMLSpanElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);

  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    Array(TOTAL_FRAMES).fill(null)
  );
  const readyFlagsRef = useRef<boolean[]>(Array(TOTAL_FRAMES).fill(false));
  const lastDrawnFrameRef = useRef<number>(-1);
  const currentProgressRef = useRef<number>(0);
  const coverRectRef = useRef({ dx: 0, dy: 0, dw: 1280, dh: 720 });
  const canvasSizeRef = useRef({ width: 1280, height: 720, dpr: 1 });

  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [firstFramePainted, setFirstFramePainted] = useState(false);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  // Helper to paint an arbitrary frame synchronously onto the HiDPI canvas
  const paintFrame = (targetIndex: number, force = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const readyIdx = findNearestReadyFrame(readyFlagsRef.current, targetIndex);
    const img = imagesRef.current[readyIdx];
    if (!img || !readyFlagsRef.current[readyIdx]) return;
    if (!force && lastDrawnFrameRef.current === readyIdx) return;

    const { dx, dy, dw, dh } = coverRectRef.current;
    ctx.drawImage(img, dx, dy, dw, dh);
    lastDrawnFrameRef.current = readyIdx;
  };

  // Size canvas cleanly to its exact rendered CSS box & DPR via ResizeObserver + ScrollTrigger refresh
  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    gsap.registerPlugin(ScrollTrigger);

    const syncCanvasDimensions = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.round(rect.width) || window.innerWidth;
      const height = Math.round(rect.height) || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d', { alpha: false });
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
      }

      canvasSizeRef.current = { width, height, dpr };
      coverRectRef.current = computeCoverRect(1280, 720, width, height, 0.42);
      paintFrame(progressToFrameIndex(currentProgressRef.current), true);
    };

    syncCanvasDimensions();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasDimensions();
    });
    resizeObserver.observe(canvas);
    ScrollTrigger.addEventListener('refresh', syncCanvasDimensions);
    window.addEventListener('resize', syncCanvasDimensions, { passive: true });

    return () => {
      resizeObserver.disconnect();
      ScrollTrigger.removeEventListener('refresh', syncCanvasDimensions);
      window.removeEventListener('resize', syncCanvasDimensions);
    };
  }, [reducedMotion]);

  // Progressive priority-ordered preloading + off-thread decode of all 144 frames
  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    const order = buildPriorityLoadOrder(TOTAL_FRAMES);
    let cursor = 0;
    const CONCURRENCY = 8;

    const loadNext = () => {
      if (cancelled || cursor >= order.length) return;
      const frameIdx = order[cursor++];
      const img = new window.Image();
      img.decoding = 'async';
      img.src = getFrameSrc(frameIdx);

      const markReady = () => {
        if (cancelled) return;
        imagesRef.current[frameIdx] = img;
        readyFlagsRef.current[frameIdx] = true;

        if (frameIdx === 0) {
          paintFrame(0, true);
          setFirstFramePainted(true);
        } else {
          // If the user is already scrubbed near this newly decoded frame, refine immediately
          const currentTarget = progressToFrameIndex(currentProgressRef.current);
          if (Math.abs(currentTarget - frameIdx) <= 4) {
            paintFrame(currentTarget, true);
          }
        }
        loadNext();
      };

      img.onload = () => {
        if (typeof img.decode === 'function') {
          img.decode().then(markReady, markReady);
        } else {
          markReady();
        }
      };

      img.onerror = () => {
        loadNext();
      };
    };

    for (let i = 0; i < CONCURRENCY; i++) {
      loadNext();
    }

    return () => {
      cancelled = true;
    };
  }, [reducedMotion]);

  // GSAP ScrollTrigger zero-delay scrub + optical depth + entrance choreography
  useEffect(() => {
    if (reducedMotion) return;

    gsap.registerPlugin(ScrollTrigger);

    const track = trackRef.current;
    if (!track) return;

    let prevChapter = 0;

    const ctx = gsap.context(() => {
      gsap.from('.hero-enter', {
        y: 22,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      const trigger = ScrollTrigger.create({
        trigger: track,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true, // Zero smoothing delay: 1:1 immediate frame lock to scroll
        fastScrollEnd: true,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const progress = self.progress;
          currentProgressRef.current = progress;

          const targetFrame = progressToFrameIndex(progress);
          paintFrame(targetFrame);

          if (canvasStageRef.current) {
            const zoom = 1 + progress * 0.045;
            canvasStageRef.current.style.transform = `scale(${zoom.toFixed(4)})`;
          }

          if (sectionRef.current) {
            sectionRef.current.dataset.frameIndex = String(targetFrame);
            sectionRef.current.dataset.scrollProgress = progress.toFixed(4);
          }

          if (frameReadoutRef.current) {
            frameReadoutRef.current.textContent = `${String(
              targetFrame + 1
            ).padStart(3, '0')} / ${TOTAL_FRAMES}`;
          }

          if (timecodeReadoutRef.current) {
            timecodeReadoutRef.current.textContent =
              frameIndexToTimecode(targetFrame);
          }

          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${Math.max(
              0.02,
              progress
            )})`;
          }

          if (scrollCueRef.current) {
            const cueOpacity = Math.max(0, 1 - progress * 16);
            scrollCueRef.current.style.opacity = String(cueOpacity);
          }

          const nextChapter = getActiveChapterIndex(progress);
          if (nextChapter !== prevChapter) {
            prevChapter = nextChapter;
            setActiveChapterIdx(nextChapter);
          }
        },
      });

      scrollTriggerRef.current = trigger;
    }, trackRef);

    return () => {
      scrollTriggerRef.current = null;
      ctx.revert();
    };
  }, [reducedMotion]);

  const handleJumpToChapter = (targetProgress: number) => {
    const trigger = scrollTriggerRef.current;
    if (!trigger) return;
    const targetScrollY =
      trigger.start + (trigger.end - trigger.start) * targetProgress;
    window.scrollTo({
      top: targetScrollY,
      behavior: 'smooth',
    });
  };

  const activeChapter = SEQUENCE_CHAPTERS[activeChapterIdx] ?? SEQUENCE_CHAPTERS[0];

  return (
    <div
      id="sequence"
      ref={trackRef}
      className={`relative w-full bg-[#050505] ${
        reducedMotion ? 'h-screen' : 'h-[380vh]'
      }`}
    >
      <section
        ref={sectionRef}
        data-testid="hero-scrub-section"
        data-frame-index="0"
        data-scroll-progress="0.0000"
        className="sticky top-0 h-screen w-full overflow-hidden bg-[#050505]"
      >
      {/* Visual Surface: Instant Frame-0 Poster + Zero-Lag Canvas Scrub (or Video for reduced motion) */}
      {reducedMotion ? (
        <video
          src={VIDEO_SRC}
          poster={getFrameSrc(0)}
          controls
          playsInline
          muted
          loop
          className="absolute inset-0 h-full w-full object-cover object-[50%_42%]"
        />
      ) : (
        <>
          <div
            ref={canvasStageRef}
            className="absolute inset-0 will-change-transform"
          >
            {!firstFramePainted && (
              <div className="absolute inset-0 pointer-events-none select-none">
                <Image
                  src={getFrameSrc(0)}
                  alt="Monochrome chiaroscuro portrait frame"
                  fill
                  priority
                  sizes="100vw"
                  referrerPolicy="no-referrer"
                  className="object-cover object-[50%_42%]"
                />
              </div>
            )}
            <canvas
              ref={canvasRef}
              data-testid="hero-scrub-canvas"
              aria-label="Interactive scroll-scrubbed monochrome portrait sequence"
              className="absolute inset-0 h-full w-full block will-change-transform"
            />
          </div>
        </>
      )}

      {/* Measured contrast scrims leaving subject eyes/face unobstructed */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/35 to-[#050505]/50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[#050505] via-[#050505]/80 to-transparent"
      />

      {/* Editorial Foreground Overlay */}
      <div className="relative z-10 mx-auto flex h-full max-w-[1320px] flex-col justify-end px-5 pb-8 pt-20 sm:px-8 sm:pb-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          {/* Bottom-Left: Dominant Headline, Narrative Beat & Primary Action */}
          <div className="max-w-xl space-y-3">
            <p className="hero-enter text-xs font-medium tracking-wide text-[#D4A359]">
              {activeChapter.indexLabel} · {activeChapter.title} · 24 fps Motion Study
            </p>

            <h1 className="hero-enter font-serif text-[clamp(2.25rem,4.5vw,3.9rem)] font-medium leading-[1.03] tracking-tight text-[#F4F2EE] text-balance">
              Light Carved in Shadow
            </h1>

            <p className="hero-enter max-w-md text-sm sm:text-base leading-relaxed text-[#D4D1CA]">
              {activeChapter.subtitle}
            </p>

            <div className="hero-enter flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={onOpenFilm}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#F4F2EE] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#050505] transition-colors duration-150 hover:bg-[#D4A359] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Watch 24fps Film
              </button>

              <button
                type="button"
                onClick={onJumpToStudies}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-2 py-2 text-xs font-medium text-[#D4D1CA] transition-colors duration-150 hover:text-[#F4F2EE] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Frame Plates
              </button>
            </div>
          </div>

          {/* Bottom-Right: Zero-Latency Tabular Timecode & Chapter Scrub Index */}
          <div className="hero-enter flex flex-col items-start gap-2.5 lg:items-end lg:min-w-[360px]">
            <div className="flex items-center gap-3 font-mono text-xs tabular-nums text-[#D4D1CA]">
              <span>Frame</span>
              <span ref={frameReadoutRef} className="text-[#F4F2EE]">
                001 / {TOTAL_FRAMES}
              </span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span ref={timecodeReadoutRef} className="text-[#D4A359]">
                00:00:00
              </span>
            </div>

            {/* Crisp 2px Progress Hairline */}
            <div className="h-[2px] w-full max-w-[360px] overflow-hidden bg-white/15">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#D4A359] will-change-transform"
                style={{ transform: 'scaleX(0.02)' }}
              />
            </div>

            {/* Interactive Chapter Scrub Jump Buttons */}
            <div
              role="group"
              aria-label="Sequence chapters"
              className="flex items-center gap-1.5 overflow-x-auto max-w-full"
            >
              {SEQUENCE_CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeChapterIdx;
                return (
                  <button
                    key={chapter.id}
                    type="button"
                    onClick={() => handleJumpToChapter(chapter.targetProgress)}
                    className={`min-h-[40px] rounded-md px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A359] ${
                      isActive
                        ? 'bg-white/15 text-[#F4F2EE] border border-white/25'
                        : 'text-[#A19E97] border border-transparent hover:text-[#F4F2EE] hover:bg-white/5'
                    }`}
                  >
                    {chapter.indexLabel}. {chapter.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Subtle initial scroll cue that dissolves immediately as scroll engages */}
        {!reducedMotion && (
          <div
            ref={scrollCueRef}
            className="pointer-events-none mt-4 hidden sm:flex items-center gap-2 text-xs text-[#A19E97]"
          >
            <ArrowDown className="h-3.5 w-3.5 text-[#D4A359]" aria-hidden="true" />
            <span>Scroll to scrub sequence</span>
          </div>
        )}
      </div>
      </section>
    </div>
  );
}
