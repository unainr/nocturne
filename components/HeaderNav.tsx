'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

interface HeaderNavProps {
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'sequence', label: 'Sequence' },
  { id: 'studies', label: 'Studies' },
  { id: 'archive', label: 'Archive' },
  { id: 'direction', label: 'Direction' },
  { id: 'inquire', label: 'Inquire' },
] as const;

type ThemeMode = 'dark' | 'light';

const THEME_EVENT = 'nocturne-theme-change';

function subscribeTheme(callback: () => void) {
  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function getThemeSnapshot(): ThemeMode {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function getThemeServerSnapshot(): ThemeMode {
  return 'dark';
}

export function applyThemeMode(next: ThemeMode) {
  document.documentElement.dataset.theme = next;
  document.documentElement.classList.toggle('dark', next === 'dark');
  try {
    localStorage.setItem('nocturne-theme', next);
  } catch {
    // Ignore storage quota or private browsing errors
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useThemeMode() {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const toggleTheme = () => applyThemeMode(theme === 'dark' ? 'light' : 'dark');
  return { theme, toggleTheme };
}

export default function HeaderNav({ onNavigate }: HeaderNavProps) {
  const { theme, toggleTheme } = useThemeMode();

  return (
    <header className="absolute top-0 inset-x-0 z-40 h-16 bg-transparent">
      <div className="mx-auto flex h-full max-w-[1380px] items-center justify-between gap-4 sm:gap-8 px-6 sm:px-10">
        <a
          href="#sequence"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('sequence');
          }}
          className="font-serif text-[21px] font-medium tracking-[0.08em] text-[#F4F2EE] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F2EE]"
        >
          Nocturne
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-[13px] tracking-[0.02em]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.id);
              }}
              className="relative py-1 whitespace-nowrap shrink-0 text-[#D4D0C8] transition-colors duration-200 hover:text-[#F4F2EE] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F2EE]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={theme === 'light'}
            data-testid="theme-toggle"
            className="inline-flex h-10 w-10 items-center justify-center rounded-none border border-white/30 bg-transparent text-[#F4F2EE] transition-colors duration-200 hover:border-[#F4F2EE] hover:bg-[#F4F2EE] hover:text-[#050505] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F2EE] cursor-pointer shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('inquire')}
            className="whitespace-nowrap shrink-0 border border-white/30 bg-transparent px-3.5 sm:px-4 py-2 text-[12px] font-medium tracking-[0.04em] text-[#F4F2EE] transition-colors duration-200 hover:border-[#F4F2EE] hover:bg-[#F4F2EE] hover:text-[#050505] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F4F2EE] cursor-pointer min-h-[40px]"
          >
            Book Screening
          </button>
        </div>
      </div>
    </header>
  );
}
