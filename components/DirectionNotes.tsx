'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FPS, TOTAL_FRAMES, VIDEO_DURATION_SECONDS } from '@/lib/scrub';
import { DIRECTION_DARKROOM_IMAGE } from '@/lib/studyAssets';

const DIRECTION_PRINCIPLES = [
  {
    index: '01',
    title: 'Single-Slit Key Lighting',
    body: 'A narrow horizontal beam across the brow and eyes anchors contrast across all 144 frames, keeping the gaze legible even as the background texture falls into deep charcoal.',
  },
  {
    index: '02',
    title: 'Continuous 180° Choreography',
    body: 'Camera dolly arc and subject counter-turn are timed to a six-second cadence so every scroll increment translates smoothly between frontispiece portrait and veiled profile.',
  },
  {
    index: '03',
    title: 'Zero-Latency Frame Architecture',
    body: 'Every frame of the 24fps master is pre-decoded into memory and painted onto a device-pixel-scaled canvas bound 1:1 to GSAP ScrollTrigger with zero artificial scrub delay.',
  },
] as const;

const TECHNICAL_METRICS = [
  {
    value: String(TOTAL_FRAMES),
    label: 'Pre-decoded Master Frames',
    context: 'Instant bidirectional scrub',
  },
  {
    value: `${FPS} fps`,
    label: 'Native Frame Cadence',
    context: `${VIDEO_DURATION_SECONDS}.00s sequence duration`,
  },
  {
    value: '0 ms',
    label: 'Keyframe Seek Delay',
    context: 'Direct canvas frame blit',
  },
  {
    value: '1280 × 720',
    label: 'Master Frame Aspect',
    context: '16:9 chiaroscuro monochrome',
  },
] as const;

export default function DirectionNotes() {
  const sectionRef = useRef<HTMLElement>(null);
  const frameCountRef = useRef<HTMLParagraphElement>(null);
  const fpsCountRef = useRef<HTMLParagraphElement>(null);
  const [activeStep, setActiveStep] = useState<number>(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.from('.direction-plate-block', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 82%',
          once: true,
        },
      });

      gsap.from('.direction-plate-iris', {
        scale: 1.07,
        duration: 1.15,
        ease: 'power2.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: section,
          start: 'top 82%',
          once: true,
        },
      });

      const plateLayer = section.querySelector('.direction-plate-parallax');
      if (plateLayer) {
        gsap.fromTo(
          plateLayer,
          { yPercent: -4 },
          {
            yPercent: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: plateLayer,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
            },
          }
        );
      }

      gsap.from('.direction-header', {
        y: 24,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.direction-header',
          start: 'top 85%',
          once: true,
        },
      });

      gsap.from('.direction-item', {
        y: 18,
        opacity: 0,
        duration: 0.72,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.direction-list',
          start: 'top 85%',
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.direction-item').forEach((item, idx) => {
        ScrollTrigger.create({
          trigger: item,
          start: 'top 62%',
          end: 'bottom 38%',
          onEnter: () => setActiveStep(idx),
          onEnterBack: () => setActiveStep(idx),
        });
      });

      gsap.from('.direction-rule', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: '.direction-metrics-strip',
          start: 'top 90%',
          once: true,
        },
      });

      gsap.from('.direction-metric', {
        y: 20,
        opacity: 0,
        duration: 0.75,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.direction-metrics-strip',
          start: 'top 88%',
          once: true,
        },
      });

      if (frameCountRef.current) {
        const counter = { val: 0 };
        gsap.to(counter, {
          val: TOTAL_FRAMES,
          duration: 1.25,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.direction-metrics-strip',
            start: 'top 88%',
            once: true,
          },
          onUpdate: () => {
            if (frameCountRef.current) {
              frameCountRef.current.textContent = String(
                Math.round(counter.val)
              );
            }
          },
        });
      }

      if (fpsCountRef.current) {
        const fpsCounter = { val: 0 };
        gsap.to(fpsCounter, {
          val: FPS,
          duration: 1.05,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.direction-metrics-strip',
            start: 'top 88%',
            once: true,
          },
          onUpdate: () => {
            if (fpsCountRef.current) {
              fpsCountRef.current.textContent = `${Math.round(
                fpsCounter.val
              )} fps`;
            }
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="direction"
      ref={sectionRef}
      className="scroll-mt-16 border-t border-[var(--border)] bg-[var(--bg)] py-24 sm:py-32 transition-colors duration-300"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 items-start">
          {/* Left Column: Borderless Darkroom Monograph Plate */}
          <figure className="direction-plate-block lg:col-span-6 space-y-4">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-none bg-[var(--plate-bg)]">
              <div className="direction-plate-parallax absolute -inset-y-4 inset-x-0 will-change-transform">
                <div className="direction-plate-iris relative h-full w-full will-change-transform">
                  <Image
                    src={DIRECTION_DARKROOM_IMAGE}
                    alt="35mm monochrome cinema film strips lit with warm tungsten edge light on dark slate"
                    fill
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    referrerPolicy="no-referrer"
                    className="object-cover"
                  />
                </div>
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050505]/45 via-transparent to-[#050505]/15"
              />
            </div>

            <figcaption className="flex flex-col gap-1.5 border-t border-[var(--border)] pt-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <span className="font-serif italic text-[15px] text-[var(--fg-secondary)]">
                Fig. 05 — 35mm silver-halide strip map lit with warm tungsten edge light.
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--fg-subtle)] shrink-0 tabular-nums">
                1:1 Frame Map
              </span>
            </figcaption>
          </figure>

          {/* Right Column: Editorial Prose & Single-Active Principle Ledger */}
          <div className="lg:col-span-6 lg:pt-1">
            <div className="direction-header space-y-4 pb-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--fg-muted)]">
                04 <span className="mx-1.5 text-[var(--border-strong)]">/</span> Cinematography &amp; Craft
              </p>
              <h2 className="font-serif text-[2.1rem] sm:text-[2.8rem] font-normal leading-[1.06] tracking-[-0.015em] text-[var(--fg)] text-balance">
                Engineered for Unbroken Motion
              </h2>
              <p className="max-w-lg text-sm sm:text-[15px] leading-[1.7] text-[var(--fg-muted)]">
                Standard browser video tags pause on inter-frame GOP boundaries
                when scrubbed backward. By binding decoded WebP frames directly
                to GSAP ScrollTrigger, every wheel notch resolves cleanly without
                stutter.
              </p>
            </div>

            <div className="direction-list divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {DIRECTION_PRINCIPLES.map((item, idx) => {
                const isActive = activeStep === idx;
                return (
                  <div
                    key={item.index}
                    data-active-step={isActive ? 'true' : 'false'}
                    onMouseEnter={() => setActiveStep(idx)}
                    className="direction-item grid grid-cols-1 gap-2.5 py-6 sm:grid-cols-12 sm:gap-5 sm:py-7 cursor-default"
                  >
                    <span
                      className={`sm:col-span-2 font-mono text-[11px] tracking-[0.18em] tabular-nums transition-colors duration-300 ${
                        isActive ? 'text-[var(--accent-warm)]' : 'text-[var(--fg-subtle)]'
                      }`}
                    >
                      {item.index}
                    </span>
                    <div className="sm:col-span-10 space-y-2">
                      <h3
                        className={`font-serif text-xl sm:text-[1.45rem] font-normal leading-snug transition-colors duration-300 ${
                          isActive ? 'text-[var(--fg)]' : 'text-[var(--fg-subtle)]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p
                        className={`text-sm leading-[1.65] transition-colors duration-300 ${
                          isActive ? 'text-[var(--fg-secondary)]' : 'text-[var(--fg-subtle)]'
                        }`}
                      >
                        {item.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Full-Width Hairline Technical Colophon Ledger */}
        <div
          aria-hidden="true"
          className="direction-rule mt-20 h-px w-full bg-[var(--border)] will-change-transform sm:mt-24"
        />
        <div className="direction-metrics-strip grid grid-cols-2 gap-x-8 gap-y-10 pt-10 lg:grid-cols-4">
          {TECHNICAL_METRICS.map((metric, idx) => (
            <div key={metric.label} className="direction-metric space-y-2">
              <p
                ref={
                  idx === 0
                    ? frameCountRef
                    : idx === 1
                      ? fpsCountRef
                      : undefined
                }
                className="font-serif text-[2rem] sm:text-[2.5rem] font-normal leading-none tracking-[-0.02em] tabular-nums text-[var(--fg)]"
              >
                {metric.value}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-secondary)]">
                {metric.label}
              </p>
              <p className="text-xs text-[var(--fg-subtle)]">{metric.context}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
