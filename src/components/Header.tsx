import React, { useEffect, useState } from 'react';
import { Sun, Moon, Plus, History } from 'lucide-react';
import { ResearchRun } from '../types/index.js';
import { Button } from './ui.js';

interface HeaderProps {
  run: ResearchRun | null;
  onReset: () => void;
  onOpenHistory: () => void;
}

type Theme = 'light' | 'dark';

function currentTheme(): Theme {
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

export const Logo: React.FC = () => (
  <div className="flex items-center gap-2.5">
    <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-ink" />
      <path d="M15 47 45 17" className="stroke-accent" strokeWidth="6" strokeLinecap="round" />
      <path d="M45 17c3-3 8-3 8 1s-4 7-8 7" className="fill-accent" />
      <circle cx="20" cy="22" r="4" className="fill-bg" />
      <circle cx="44" cy="44" r="4" className="fill-bg" />
    </svg>
    <span className="font-serif text-[22px] leading-none tracking-tight text-ink">
      Competitor{' '}<span className="italic text-accent">Autopsy</span>
    </span>
  </div>
);

export const Header: React.FC<HeaderProps> = ({ run, onReset, onOpenHistory }) => {
  const [theme, setTheme] = useState<Theme>(currentTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f4f1ea' : '#0e0d0c');
    try {
      localStorage.setItem('ca-theme', theme);
    } catch {
      // Storage may be unavailable (private mode); the theme still applies for this session
    }
  }, [theme]);

  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onReset} className="cursor-pointer" aria-label="Competitor Autopsy home">
          <Logo />
        </button>

        <div className="flex items-center gap-2">
          {run && (
            <Button variant="secondary" size="sm" onClick={onReset}>
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New case</span>
            </Button>
          )}
          <button
            type="button"
            onClick={onOpenHistory}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-line bg-raised px-2.5 text-sub shadow-soft transition hover:text-ink cursor-pointer"
            title="Past cases"
            aria-label="Past cases"
          >
            <History className="h-4 w-4" />
            <span className="hidden text-xs font-medium sm:inline">History</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme(nextTheme)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-raised text-sub shadow-soft transition hover:text-ink cursor-pointer"
            title={`Switch to ${nextTheme} mode`}
            aria-label={`Switch to ${nextTheme} mode`}
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
