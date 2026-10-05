import React, { useEffect } from 'react';
import { X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { EvidenceRecord } from '../types/index.js';
import { SOURCE_TYPE_LABEL, Tag, hostOf, shortId } from './ui.js';

interface EvidenceModalProps {
  evidence: EvidenceRecord | null;
  competitorName?: string;
  onClose: () => void;
}

/** Slide-over drawer showing an evidence excerpt and its provenance. */
export const EvidenceModal: React.FC<EvidenceModalProps> = ({ evidence, competitorName, onClose }) => {
  useEffect(() => {
    if (!evidence) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [evidence, onClose]);

  if (!evidence) return null;

  const rows = [
    { label: 'Competitor', value: competitorName || evidence.competitorId },
    { label: 'Source type', value: SOURCE_TYPE_LABEL[evidence.sourceType] || evidence.sourceType },
    { label: 'Retrieved', value: new Date(evidence.retrievedAt).toLocaleString() },
    { label: 'Evidence ID', value: evidence.id, mono: true },
  ];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Evidence ${evidence.id}`}>
      <div className="absolute inset-0 bg-bg/70 backdrop-blur-sm animate-fade-up" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col border-l border-line bg-surface shadow-lift animate-slide-in">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <span className="font-mono text-xs text-faint">
            EXHIBIT <span className="text-accent">{shortId(evidence.id).padStart(2, '0')}</span>
          </span>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sub transition hover:bg-ink/5 hover:text-ink cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8">
          {evidence.dimensions && evidence.dimensions.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-1">
              {evidence.dimensions.map((d) => (
                <Tag key={d} tone="accent" className="normal-case">
                  {d}
                </Tag>
              ))}
            </div>
          )}

          <blockquote className="border-l-2 border-accent pl-5 font-serif text-2xl leading-snug text-ink">
            “{evidence.excerpt}”
          </blockquote>

          <div className="mt-6 flex items-center gap-2 text-xs text-ok">
            <ShieldCheck className="h-4 w-4" />
            Matched word for word against the retrieved page text
          </div>

          <a
            href={evidence.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 flex items-center gap-3 rounded-xl border border-line bg-raised p-4 transition hover:border-accent/50 group"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-ink">{evidence.sourceTitle}</div>
              <div className="truncate font-mono text-[11px] text-faint">{evidence.sourceUrl}</div>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-sub transition group-hover:text-accent" />
          </a>

          <dl className="mt-8 divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between gap-4 py-3 text-sm">
                <dt className="text-sub">{r.label}</dt>
                <dd className={`truncate text-right text-ink ${r.mono ? 'font-mono text-xs' : ''}`}>{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 font-mono text-[11px] text-faint">{hostOf(evidence.sourceUrl)} · page content is untrusted data</p>
        </div>
      </aside>
    </div>
  );
};
