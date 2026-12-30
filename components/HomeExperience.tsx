'use client';

import { useCallback, useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HeaderNav from './HeaderNav';
import HeroScrollScrub from './HeroScrollScrub';
import StudiesShowcase from './StudiesShowcase';
import WardrobeRailSection from './WardrobeRailSection';
import DirectionNotes from './DirectionNotes';
import InquirySection from './InquirySection';
import FilmLightboxModal, { LightboxState } from './FilmLightboxModal';

export default function HomeExperience() {
  const [lightbox, setLightbox] = useState<LightboxState>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const handleNavigate = useCallback((sectionId: string) => {
    if (sectionId === 'sequence') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] transition-colors duration-300">
      <HeaderNav onNavigate={handleNavigate} />

      <main>
        <HeroScrollScrub
          onOpenFilm={() => setLightbox({ type: 'film' })}
          onJumpToStudies={() => handleNavigate('studies')}
        />
        <StudiesShowcase
          onSelectPlate={(plate) => setLightbox({ type: 'plate', plate })}
        />
        <WardrobeRailSection
          onRequestFitting={() => handleNavigate('inquire')}
        />
        <DirectionNotes />
      </main>

      <InquirySection />

      <FilmLightboxModal
        state={lightbox}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
