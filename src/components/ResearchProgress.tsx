import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { ResearchRun } from '../types/index.js';
import { Monogram } from './ui.js';

// Typical timings (seconds) for each pipeline stage, used only to pace the visual checklist
const STAGES = [
  { label: 'Searching the web for official, pricing, docs and review pages', at: 0 },
  { label: 'Reading competitor pages', at: 12 },
  { label: 'Extracting verbatim quotes per dimension', at: 25 },
  { label: 'Building the comparison matrix', at: 55 },
  { label: 'Drafting hypotheses and validating citations', at: 75 },
];

export const ResearchProgress: React.FC<{ run: ResearchRun }> = ({ run }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(timer);
  }, []);

  const active = STAGES.reduce((acc, stage, i) => (elapsed >= stage.at ? i : acc), 0);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-2xl py-10 animate-fade-up">
      <div className="eyebrow mb-3 flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        </span>
        Research in progress
        <span className="ml-auto font-mono text-sub tabular-nums">{mm}:{ss}</span>
      </div>
      <h1 className="font-serif text-4xl leading-tight tracking-tight text-ink sm:text-5xl">
        Opening the case on <span className="italic">{run.category}</span>
      </h1>
      <p className="mt-3 text-[15px] text-sub">
        This usually takes one to three minutes. Every quote is checked against its source before it is kept.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {run.competitors.map((c, i) => (
          <span key={c.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 text-sm">
            <Monogram name={c.name} index={i} size="sm" />
            {c.name}
          </span>
        ))}
      </div>

      <div className="relative mt-8 h-px overflow-hidden bg-line">
        <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-accent to-transparent animate-scan" />
      </div>

      <ol className="mt-6 space-y-3">
        {STAGES.map((stage, i) => {
          const done = i < active;
          const current = i === active;
          return (
            <li key={stage.label} className={`flex items-center gap-3 text-sm transition ${i > active ? 'text-faint' : 'text-ink'}`}>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] ${
                  done
                    ? 'border-ok/40 bg-ok/10 text-ok'
                    : current
                    ? 'border-accent/50 bg-accent/10 text-accent'
                    : 'border-line text-faint'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : String(i + 1).padStart(2, '0')}
              </span>
              <span className={current ? 'font-medium' : ''}>{stage.label}</span>
              {current && <span className="ml-auto h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />}
            </li>
          );
        })}
      </ol>
      <p className="mt-6 font-mono text-[11px] text-faint">Stage timing is approximate.</p>
    </div>
  );
};
