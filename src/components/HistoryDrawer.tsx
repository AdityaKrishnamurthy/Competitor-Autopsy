import React, { useEffect, useState } from 'react';
import { X, Loader2, Trash2, ArrowRight, FolderOpen } from 'lucide-react';
import { RunStatus } from '../types/index.js';
import { Monogram } from './ui.js';

export interface CaseSummary {
  id: string;
  category: string;
  objective: string;
  competitors: string[];
  status: RunStatus;
  createdAt: string;
  updatedAt: string;
  evidenceCount: number;
  hypothesesCount: number;
  citationsValid: boolean;
}

interface HistoryDrawerProps {
  isOpen: boolean;
  activeRunId?: string;
  onClose: () => void;
  onOpenCase: (id: string) => Promise<void>;
}

function relativeTime(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({ isOpen, activeRunId, onClose, onOpenCase }) => {
  const [cases, setCases] = useState<CaseSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDeleteId(null);
    fetch('/api/cases')
      .then((res) => {
        if (!res.ok) throw new Error('Could not load case history');
        return res.json();
      })
      .then((data) => setCases(data.cases))
      .catch((err) => setError(err.message));

    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleOpen = async (id: string) => {
    setOpeningId(id);
    try {
      await onOpenCase(id);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not open this case');
    } finally {
      setOpeningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    const res = await fetch(`/api/cases/${id}`, { method: 'DELETE' });
    if (res.ok || res.status === 404) {
      setCases((prev) => prev?.filter((c) => c.id !== id) || null);
    } else {
      setError('Could not delete this case');
    }
    setConfirmDeleteId(null);
  };

  const q = query.trim().toLowerCase();
  const visible = (cases || []).filter(
    (c) => !q || c.category.toLowerCase().includes(q) || c.competitors.some((n) => n.toLowerCase().includes(q))
  );

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Case history">
      <div className="absolute inset-0 bg-bg/70 backdrop-blur-sm animate-fade-up" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-lift animate-slide-in">
        <div className="flex items-start justify-between border-b border-line px-6 py-5">
          <div>
            <div className="eyebrow">Archive</div>
            <h2 className="mt-1 font-serif text-3xl leading-none text-ink">
              Past <span className="italic">cases</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sub transition hover:bg-ink/5 hover:text-ink cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cases && cases.length > 3 && (
          <div className="border-b border-line px-6 py-3">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by category or competitor…"
              className="field"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {error && (
            <div className="m-6 rounded-xl border border-bad/30 bg-bad/10 p-3 text-sm text-ink">{error}</div>
          )}

          {!cases && !error && (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-sub">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading cases…
            </div>
          )}

          {cases && cases.length === 0 && (
            <div className="flex flex-col items-center px-8 py-16 text-center">
              <FolderOpen className="h-8 w-8 text-faint" />
              <p className="mt-4 font-serif text-2xl text-ink">No cases yet</p>
              <p className="mt-1 text-sm text-sub">Finished research is saved here automatically.</p>
            </div>
          )}

          <ul className="divide-y divide-line">
            {visible.map((c) => {
              const isActive = c.id === activeRunId;
              return (
                <li key={c.id} className="group relative">
                  <button
                    type="button"
                    onClick={() => handleOpen(c.id)}
                    disabled={openingId !== null}
                    className={`block w-full px-6 py-5 text-left transition hover:bg-raised cursor-pointer disabled:cursor-wait ${
                      isActive ? 'bg-accent/[0.06]' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 font-mono text-[11px] text-faint">
                      <span>{relativeTime(c.updatedAt)}</span>
                      {isActive && <span className="text-accent">· open now</span>}
                      {c.status === 'partial_results' && <span className="text-warn">· partial</span>}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 pr-8">
                      <span className="truncate font-serif text-2xl leading-tight text-ink">{c.category}</span>
                      {openingId === c.id ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
                      ) : (
                        <ArrowRight className="h-4 w-4 shrink-0 -translate-x-1 text-accent opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                      )}
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-sub">{c.objective}</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex -space-x-1.5">
                        {c.competitors.map((name, i) => (
                          <span key={name} className="rounded-lg bg-surface ring-2 ring-surface">
                            <Monogram name={name} index={i} size="sm" />
                          </span>
                        ))}
                      </div>
                      <span className="truncate text-xs text-sub">{c.competitors.join(' · ')}</span>
                    </div>
                    <div className="mt-3 flex gap-4 font-mono text-[11px] text-faint">
                      <span>
                        <span className="text-ink">{c.evidenceCount}</span> excerpts
                      </span>
                      <span>
                        <span className="text-ink">{c.hypothesesCount}</span> hypotheses
                      </span>
                      <span className={c.citationsValid ? 'text-ok' : 'text-bad'}>
                        {c.citationsValid ? 'citations valid' : 'citation issues'}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    onBlur={() => setConfirmDeleteId(null)}
                    className={`absolute right-4 top-4 flex h-8 items-center gap-1 rounded-lg px-2 text-xs transition cursor-pointer ${
                      confirmDeleteId === c.id
                        ? 'bg-bad text-white'
                        : 'text-faint opacity-0 hover:bg-bad/10 hover:text-bad group-hover:opacity-100 focus:opacity-100'
                    }`}
                    aria-label={`Delete case ${c.category}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {confirmDeleteId === c.id && 'Delete?'}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {cases && cases.length > 0 && (
          <div className="border-t border-line px-6 py-3 font-mono text-[11px] text-faint">
            {cases.length} saved case{cases.length === 1 ? '' : 's'} · stored on this server
          </div>
        )}
      </aside>
    </div>
  );
};
