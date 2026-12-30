'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check } from 'lucide-react';
import { InquiryFormInput, validateInquiryForm } from '@/lib/scrub';
import { useThemeMode } from './HeaderNav';

const COMMISSION_FORMATS = [
  '35mm Screening Print',
  'Gallery Loop Installation',
  'Atelier Wardrobe Fitting',
] as const;

const STUDIO_SPECS = [
  { label: 'Projection Master', value: 'ProRes 4444 · 24 fps', mono: true },
  { label: 'Archive Editions', value: '12 Looks · Signed Proofs', mono: true },
  { label: 'Atelier Studio', value: 'By Private Appointment', mono: false },
] as const;

export default function InquirySection() {
  const footerRef = useRef<HTMLElement>(null);
  const { theme, toggleTheme } = useThemeMode();
  const [discipline, setDiscipline] = useState<string>(COMMISSION_FORMATS[0]);
  const [form, setForm] = useState<InquiryFormInput>({
    name: '',
    email: '',
    brief: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof InquiryFormInput, string>>
  >({});
  const [submittedNote, setSubmittedNote] = useState<{
    name: string;
    format: string;
  } | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const el = footerRef.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      gsap.from('.inquire-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      });

      gsap.from('.inquire-spec-row', {
        y: 12,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.inquire-specs',
          start: 'top 88%',
          once: true,
        },
      });
    }, footerRef);

    return () => ctx.revert();
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = validateInquiryForm(form);
    if (!result.valid) {
      setErrors(result.errors);
      setSubmittedNote(null);
      return;
    }

    setErrors({});
    setSubmittedNote({ name: form.name.trim(), format: discipline });
    setForm({ name: '', email: '', brief: '' });
  };

  return (
    <footer
      id="inquire"
      ref={footerRef}
      className="scroll-mt-16 border-t border-[var(--border)] bg-[var(--bg)] pt-24 pb-14 sm:pt-32 transition-colors duration-300"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-20">
          {/* Left Column: Atelier Monograph Heading & Spec Ledger */}
          <div className="inquire-reveal lg:col-span-5 flex flex-col justify-between space-y-10">
            <div className="space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--fg-muted)]">
                05 <span className="mx-1.5 text-[var(--border-strong)]">/</span> Private Inquiries
              </p>
              <h2 className="font-serif text-[2.1rem] sm:text-[2.8rem] font-normal leading-[1.06] tracking-[-0.015em] text-[var(--fg)] text-balance">
                Request a Studio Print or Commission
              </h2>
              <p className="max-w-md text-sm sm:text-[15px] leading-[1.7] text-[var(--fg-muted)]">
                Available for gallery installations, bespoke motion direction,
                and private atelier fittings for editorial campaigns.
              </p>
            </div>

            <dl className="inquire-specs divide-y divide-[var(--border)] border-y border-[var(--border)]">
              {STUDIO_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="inquire-spec-row flex items-baseline justify-between gap-4 py-3.5"
                >
                  <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--fg-subtle)]">
                    {spec.label}
                  </dt>
                  <dd
                    className={`text-xs text-[var(--fg-secondary)] ${
                      spec.mono ? 'font-mono tabular-nums' : ''
                    }`}
                  >
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right Column: Borderless Underline Editorial Form */}
          <div className="inquire-reveal lg:col-span-7 lg:pt-2">
            <form onSubmit={handleSubmit} noValidate className="space-y-8">
              {submittedNote && (
                <div
                  role="status"
                  className="flex items-start gap-3 border-l-2 border-[var(--fg)] bg-[var(--bg-subtle)] px-4 py-3.5 text-sm text-[var(--fg)]"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-warm)]"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed">
                    {submittedNote.format} request received for{' '}
                    {submittedNote.name}. Our studio producer will respond within
                    one business day.
                  </span>
                </div>
              )}

              <div className="space-y-3">
                <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-muted)]">
                  Commission Format
                </span>
                <div
                  role="group"
                  aria-label="Commission format"
                  className="flex flex-wrap gap-x-6 gap-y-2 border-b border-[var(--border)]"
                >
                  {COMMISSION_FORMATS.map((option) => {
                    const active = discipline === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDiscipline(option)}
                        className={`relative -mb-px min-h-[40px] border-b pb-3 pt-1 text-left font-mono text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:text-[var(--fg)] ${
                          active
                            ? 'border-[var(--fg)] text-[var(--fg)]'
                            : 'border-transparent text-[var(--fg-subtle)] hover:text-[var(--fg-secondary)]'
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="inquiry-name"
                    className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-muted)]"
                  >
                    Name or Studio
                  </label>
                  <input
                    id="inquiry-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, name: e.target.value }));
                      if (errors.name) {
                        setErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder="Elena Vance"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'inquiry-name-error' : undefined}
                    className="w-full min-h-[44px] rounded-none border-0 border-b border-[var(--border-strong)] bg-transparent px-0 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--placeholder)] transition-colors duration-150 focus:border-[var(--fg)] focus:outline-none"
                  />
                  {errors.name && (
                    <p
                      id="inquiry-name-error"
                      className="pt-1 text-xs text-[var(--error-text)]"
                    >
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="inquiry-email"
                    className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-muted)]"
                  >
                    Email Address
                  </label>
                  <input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, email: e.target.value }));
                      if (errors.email) {
                        setErrors((prev) => ({ ...prev, email: undefined }));
                      }
                    }}
                    placeholder="elena@atelier.film"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? 'inquiry-email-error' : undefined
                    }
                    className="w-full min-h-[44px] rounded-none border-0 border-b border-[var(--border-strong)] bg-transparent px-0 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--placeholder)] transition-colors duration-150 focus:border-[var(--fg)] focus:outline-none"
                  />
                  {errors.email && (
                    <p
                      id="inquiry-email-error"
                      className="pt-1 text-xs text-[var(--error-text)]"
                    >
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="inquiry-brief"
                  className="block font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--fg-muted)]"
                >
                  Project or Screening Note
                </label>
                <textarea
                  id="inquiry-brief"
                  name="brief"
                  rows={3}
                  value={form.brief}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, brief: e.target.value }));
                    if (errors.brief) {
                      setErrors((prev) => ({ ...prev, brief: undefined }));
                    }
                  }}
                  placeholder="Share exhibition dates, projection format, or campaign scope."
                  aria-invalid={Boolean(errors.brief)}
                  aria-describedby={
                    errors.brief ? 'inquiry-brief-error' : undefined
                  }
                  className="w-full rounded-none border-0 border-b border-[var(--border-strong)] bg-transparent px-0 py-3 text-sm text-[var(--fg)] placeholder:text-[var(--placeholder)] transition-colors duration-150 focus:border-[var(--fg)] focus:outline-none resize-y"
                />
                {errors.brief && (
                  <p id="inquiry-brief-error" className="pt-1 text-xs text-[var(--error-text)]">
                    {errors.brief}
                  </p>
                )}
              </div>

              <div className="flex flex-col-reverse items-start justify-between gap-4 pt-2 sm:flex-row sm:items-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--fg-subtle)]">
                  Direct response within 24 hours
                </span>
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-none bg-[var(--cta-bg)] px-7 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--cta-fg)] transition-colors duration-150 hover:bg-[var(--cta-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--fg)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Request Screening
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Quiet Copyright Footer */}
        <div className="inquire-reveal mt-20 flex flex-col gap-4 border-t border-[var(--border)] pt-8 text-xs text-[var(--fg-subtle)] sm:mt-24 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em]">
            © 2026 Nocturne Motion Study. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6 font-mono text-[10px] uppercase tracking-[0.16em]">
            <a href="#sequence" className="hover:text-[var(--fg)] transition-colors">
              Sequence
            </a>
            <a href="#studies" className="hover:text-[var(--fg)] transition-colors">
              Studies
            </a>
            <a href="#archive" className="hover:text-[var(--fg)] transition-colors">
              Archive
            </a>
            <a href="#direction" className="hover:text-[var(--fg)] transition-colors">
              Direction
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              className="uppercase hover:text-[var(--fg)] transition-colors cursor-pointer"
            >
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
