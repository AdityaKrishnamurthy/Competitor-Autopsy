import React, { useState } from 'react';
import { EvidenceRecord, ResearchRun, SourceType } from '../types/index.js';
import { Search, AlertTriangle, ChevronDown } from 'lucide-react';
import { EvidenceNormalizer } from '../core/EvidenceNormalizer.js';
import { Monogram, SOURCE_TYPE_LABEL, SectionHeader, Tag, hostOf, shortId } from './ui.js';

interface StepEvidenceProps {
  run: ResearchRun;
  onSelectEvidence: (evidence: EvidenceRecord) => void;
}

export const StepEvidence: React.FC<StepEvidenceProps> = ({ run, onSelectEvidence }) => {
  const [selectedCompId, setSelectedCompId] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showFailures, setShowFailures] = useState(false);

  const filteredEvidence = EvidenceNormalizer.filterEvidence(run.evidence, {
    competitorId: selectedCompId === 'all' ? undefined : selectedCompId,
    sourceType: selectedType === 'all' ? undefined : (selectedType as SourceType),
    searchQuery: searchQuery.trim() || undefined,
  });

  const compIndex = (id: string) => run.competitors.findIndex((c) => c.id === id);
  const compName = (id: string) => run.competitors.find((c) => c.id === id)?.name || id;
  const presentTypes = Array.from(new Set(run.evidence.map((e) => e.sourceType)));

  return (
    <div>
      <SectionHeader
        index="04"
        label="Evidence"
        title={
          <>
            The <span className="italic">exhibits</span>
          </>
        }
        description={`${run.evidence.length} excerpts, each copied word for word from a public page and checked against the source text.`}
      />

      {run.sourceFailures.length > 0 && (
        <div className="mb-6 overflow-hidden rounded-2xl border border-warn/30 bg-warn/[0.07]">
          <button
            type="button"
            onClick={() => setShowFailures(!showFailures)}
            className="flex w-full items-center gap-2 px-5 py-3.5 text-left text-sm text-ink cursor-pointer"
          >
            <AlertTriangle className="h-4 w-4 text-warn" />
            <span className="flex-1">
              {run.sourceFailures.length} source{run.sourceFailures.length === 1 ? '' : 's'} could not be retrieved
            </span>
            <ChevronDown className={`h-4 w-4 text-sub transition ${showFailures ? 'rotate-180' : ''}`} />
          </button>
          {showFailures && (
            <ul className="divide-y divide-warn/20 border-t border-warn/20 px-5 text-xs">
              {run.sourceFailures.map((f, i) => (
                <li key={i} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className="font-medium text-ink">{compName(f.competitorId)}</span>{' '}
                    <span className="font-mono text-sub break-all">{f.sourceUrl}</span>
                  </span>
                  <span className="font-mono text-warn">{f.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            type="text"
            placeholder="Search excerpts, titles or URLs…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="field pl-10"
          />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1">
          {[{ id: 'all', name: 'All' }, ...run.competitors].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCompId(c.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] transition cursor-pointer ${
                selectedCompId === c.id ? 'bg-ink text-bg' : 'text-sub hover:text-ink'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="field lg:w-44"
          aria-label="Source type"
        >
          <option value="all">All source types</option>
          {presentTypes.map((t) => (
            <option key={t} value={t}>
              {SOURCE_TYPE_LABEL[t] || t}
            </option>
          ))}
        </select>
      </div>

      {filteredEvidence.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-edge p-16 text-center text-sm text-sub">
          No exhibits match these filters.
        </div>
      ) : (
        <div className="columns-1 gap-4 md:columns-2 xl:columns-3 [&>*]:mb-4">
          {filteredEvidence.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => onSelectEvidence(ev)}
              className="group block w-full break-inside-avoid rounded-2xl border border-line bg-surface p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-edge hover:shadow-lift cursor-pointer"
            >
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-faint">
                  EXHIBIT <span className="text-accent">{shortId(ev.id).padStart(2, '0')}</span>
                </span>
                <div className="flex gap-1">
                  {ev.dimensions?.map((d) => (
                    <Tag key={d} className="normal-case">
                      {d}
                    </Tag>
                  ))}
                </div>
              </div>

              <p className="border-l-2 border-accent/60 pl-3.5 font-serif text-lg leading-snug text-ink">
                “{ev.excerpt}”
              </p>

              <div className="mt-5 flex items-center gap-2.5 border-t border-line pt-4">
                <Monogram name={compName(ev.competitorId)} index={compIndex(ev.competitorId)} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-ink">{ev.sourceTitle}</div>
                  <div className="truncate font-mono text-[11px] text-faint">
                    {hostOf(ev.sourceUrl)} · {SOURCE_TYPE_LABEL[ev.sourceType] || ev.sourceType}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
