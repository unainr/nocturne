'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { STUDY_PLATES, StudyPlate, getFrameSrc } from '@/lib/scrub';
import { STUDY_PLATE_IMAGES } from '@/lib/studyAssets';

interface StudiesShowcaseProps {
  onSelectPlate: (plate: StudyPlate) => void;
}

export default function StudiesShowcase({ onSelectPlate }: StudiesShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      gsap.from('.studies-header', {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.studies-rule', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.0,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: section,
          start: 'top 84%',
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.study-figure').forEach((fig) => {
        gsap.from(fig, {
          y: 36,
          opacity: 0,
          duration: 0.95,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: fig,
            start: 'top 86%',
            once: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('.study-parallax').forEach((layer, idx) => {
        const travel = idx % 2 === 0 ? 4.5 : 3.5;
        gsap.fromTo(
          layer,
          { yPercent: -travel },
          {
            yPercent: travel,
            ease: 'none',
            scrollTrigger: {
              trigger: layer,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const [plateOne, plateTwo, plateThree, plateFour] = STUDY_PLATES;

  const renderPlate = (
    plate: StudyPlate,
    idx: number,
    aspectClass: string,
    sizes: string,
    objectClass = 'object-center',
    priority = false
  ) => {
    const imageSrc = STUDY_PLATE_IMAGES[plate.id] ?? getFrameSrc(plate.frameIndex);
    const num = String(idx + 1).padStart(2, '0');

    return (
      <figure className="study-figure group">
        <button
          type="button"
          onClick={() => onSelectPlate(plate)}
          className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)]"
        >
          <div
            className={`relative w-full overflow-hidden bg-[var(--plate-bg)] ${aspectClass}`}
          >
            <div className="study-parallax absolute -inset-y-5 inset-x-0 will-change-transform">
              <Image
                src={imageSrc}
                alt={plate.title}
                fill
                priority={priority}
                sizes={sizes}
                referrerPolicy="no-referrer"
                className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035] ${objectClass}`}
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-black/10 transition-opacity duration-500 group-hover:opacity-0"
            />
          </div>

          <figcaption className="mt-4 flex flex-col gap-2 border-t border-[var(--border)] pt-3.5 transition-colors duration-300 group-hover:border-[var(--border-strong)]">
            <div className="flex items-center justify-between gap-4 text-[12px]">
              <div className="flex items-center gap-2.5 text-[var(--fg-muted)]">
                <span className="font-mono tabular-nums text-[var(--fg)]">
                  Fig. {num}
                </span>
                <span aria-hidden="true" className="text-[var(--border-strong)]">
                  /
                </span>
                <span className="font-mono tabular-nums">{plate.timecode}</span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] tracking-[0.04em] text-[var(--fg-muted)] transition-colors duration-200 group-hover:text-[var(--fg)]">
                <span>Inspect</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <h3 className="font-serif text-[26px] sm:text-[30px] font-medium leading-[1.12] tracking-[-0.01em] text-[var(--fg)]">
                {plate.title}
              </h3>
              <span className="text-[12px] text-[var(--fg-muted)] whitespace-nowrap shrink-0">
                {plate.optics}
              </span>
            </div>

            <p className="max-w-xl text-[14px] leading-[1.6] text-[var(--fg-muted)]">
              {plate.lightingNote}
            </p>
          </figcaption>
        </button>
      </figure>
    );
  };

  return (
    <section
      id="studies"
      ref={sectionRef}
      className="scroll-mt-16 border-t border-[var(--border)] bg-[var(--bg)] py-24 sm:py-36 transition-colors duration-300"
    >
      <div className="mx-auto max-w-[1380px] px-6 sm:px-10">
        <div className="studies-header flex flex-col gap-6 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--fg-muted)]">
              02 / Exhibition Plates
            </p>
            <h2 className="font-serif text-[clamp(2.25rem,4.2vw,3.5rem)] font-medium leading-[1.06] tracking-[-0.015em] text-[var(--fg)] text-balance">
              Four Studies in Shadow &amp; Form
            </h2>
          </div>
          <p className="max-w-sm text-[14px] leading-[1.65] text-[var(--fg-muted)]">
            Selected lighting plates spanning double-faced wool tailoring,
            textile relief, tungsten optics, and raw architectural light.
          </p>
        </div>

        <div
          aria-hidden="true"
          className="studies-rule h-px w-full bg-[var(--border)] will-change-transform"
        />

        {/* Spread 01: Asymmetric Monograph Pair */}
        <div className="mt-14 grid grid-cols-1 gap-y-16 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14 items-start">
          <div className="lg:col-span-7">
            {renderPlate(
              plateOne,
              0,
              'aspect-[4/3]',
              '(max-width: 1024px) 100vw, 58vw',
              'object-[50%_20%]',
              true
            )}
          </div>
          <div className="lg:col-span-5 lg:mt-24">
            {renderPlate(
              plateTwo,
              1,
              'aspect-[4/5]',
              '(max-width: 1024px) 100vw, 40vw',
              'object-center'
            )}
          </div>
        </div>

        {/* Spread 02: Offset Cinema Diptych */}
        <div className="mt-20 sm:mt-28 grid grid-cols-1 gap-y-16 lg:grid-cols-12 lg:gap-x-10 xl:gap-x-14 items-start">
          <div className="lg:col-span-5 lg:mt-16">
            {renderPlate(
              plateThree,
              2,
              'aspect-[4/3]',
              '(max-width: 1024px) 100vw, 40vw',
              'object-center'
            )}
          </div>
          <div className="lg:col-span-7">
            {renderPlate(
              plateFour,
              3,
              'aspect-[16/10]',
              '(max-width: 1024px) 100vw, 58vw',
              'object-center'
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
