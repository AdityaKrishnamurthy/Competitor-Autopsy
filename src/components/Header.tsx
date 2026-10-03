import React from 'react';
import { ShieldCheck, Database, Play, AlertCircle, FileText, Info } from 'lucide-react';
import { ResearchRun } from '../types/index.js';

interface HeaderProps {
  run: ResearchRun | null;
  onOpenDemoGuide: () => void;
  onReset: () => void;
}

export const Header: React.FC<HeaderProps> = ({ run, onOpenDemoGuide, onReset }) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">Competitor Autopsy</span>
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800/50">
                Evidence-First
              </span>
            </div>
            <p className="text-xs text-slate-400">Verifiable competitor intelligence & opportunity hypotheses</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {run && (
            <div className="hidden md:flex items-center gap-2 bg-slate-800/80 border border-slate-700/60 rounded-lg px-3 py-1.5 text-xs">
              <span className="text-slate-400">Provider:</span>
              <span className="font-mono text-emerald-400 font-medium uppercase">{run.provider}</span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">Status:</span>
              <span className="font-mono text-blue-400 font-medium capitalize">{run.status.replace('_', ' ')}</span>
            </div>
          )}

          <button
            onClick={onOpenDemoGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 transition-all"
            title="Loom 5-minute demo script checklist"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Loom Demo Guide</span>
          </button>

          {run && (
            <button
              onClick={onReset}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all"
            >
              New Run
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
