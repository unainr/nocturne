'use client';

import { useCallback, useMemo, useState } from 'react';
import { ClothingRailHero } from '@/components/ui/product-rail-gallery';
import {
  NOCTURNE_RAIL_PRODUCTS,
  filterRailProducts,
} from '@/lib/railProducts';
import { WARDROBE_CATEGORIES, type WardrobeCategory } from '@/lib/scrub';

interface WardrobeRailSectionProps {
  onRequestFitting: () => void;
}

export default function WardrobeRailSection({
  onRequestFitting,
}: WardrobeRailSectionProps) {
  const [category, setCategory] = useState<WardrobeCategory>('all');

  const filteredItems = useMemo(
    () => filterRailProducts(NOCTURNE_RAIL_PRODUCTS, category),
    [category]
  );

  const handleRequestAction = useCallback(() => {
    onRequestFitting();
  }, [onRequestFitting]);

  return (
    <div
      id="archive"
      className="scroll-mt-16 border-t border-[var(--border)] bg-[var(--bg)] py-16 sm:py-24 transition-colors duration-300"
    >
      <ClothingRailHero
        key={category}
        items={filteredItems}
        hanger="none"
        initialActive={category === 'all' ? 2 : 0}
        autoplay={false}
        eyebrow="03 / Archive Rail · AW26 Capsule"
        heading="Atelier Collection"
        caption="Brush across the rail, drag any hanger sideways, or lift a piece to inspect in 3D."
        onRequestAction={handleRequestAction}
        toolbar={
          <div
            role="group"
            aria-label="Filter wardrobe silhouettes"
            className="flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            {WARDROBE_CATEGORIES.map((cat) => {
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategory(cat.id)}
                  className={`relative min-h-[40px] py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)] ${
                    selected
                      ? 'text-[var(--fg)]'
                      : 'text-[var(--fg-subtle)] hover:text-[var(--fg-secondary)]'
                  }`}
                >
                  {cat.label}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left bg-[var(--fg)] transition-transform duration-300 ${
                      selected ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        }
        action={
          <button
            type="button"
            onClick={onRequestFitting}
            className="min-h-[44px] border-b border-[var(--border-strong)] px-1 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--fg-secondary)] transition-colors duration-150 hover:border-[var(--fg)] hover:text-[var(--fg)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--fg)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Request Private Fitting
          </button>
        }
        labels={{
          front: 'Front',
          back: 'Back',
          close: 'Close',
          show: 'Show',
          inspect: 'Inspect Piece',
        }}
      />
    </div>
  );
}
