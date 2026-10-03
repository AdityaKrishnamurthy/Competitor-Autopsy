import React, { useState } from 'react';
import { EvidenceRecord, ResearchRun, SourceType } from '../types/index.js';
import { Search, ExternalLink, Calendar, AlertTriangle, ShieldCheck, Database, Filter } from 'lucide-react';
import { EvidenceNormalizer } from '../core/EvidenceNormalizer.js';

interface StepEvidenceProps {
  run: ResearchRun;
  onSelectEvidence: (evidence: EvidenceRecord) => void;
}

export const StepEvidence: React.FC<StepEvidenceProps> = ({ run, onSelectEvidence }) => {
  const [selectedCompId, setSelectedCompId] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredEvidence = EvidenceNormalizer.filterEvidence(run.evidence, {
    competitorId: selectedCompId === 'all' ? undefined : selectedCompId,
    sourceType: selectedType === 'all' ? undefined : (selectedType as SourceType),
    searchQuery: searchQuery.trim() || undefined,
  });

  const getCompetitorName = (id: string) => {
    return run.competitors.find((c) => c.id === id)?.name || id;
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium mb-2">
            <Database className="w-3.5 h-3.5" />
            <span>Normalized Evidence Cards ({run.evidence.length} Total Records)</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Source Cards & Traceability Index
          </h1>
          <p className="text-xs text-slate-400">
            Every material observation maps to one of these stable evidence IDs. Click any card for excerpt provenance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
            Provider: <strong className="text-emerald-400 uppercase">{run.provider}</strong>
          </span>
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
            Deduplicated: <strong className="text-emerald-400">Safely merged</strong>
          </span>
        </div>
      </div>

      {/* Source Failures Alert if any */}
      {run.sourceFailures && run.sourceFailures.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span>Source Retrieval Warnings ({run.sourceFailures.length} partial failures)</span>
          </div>
          <p className="text-slate-300">
            The research provider encountered timeouts/errors for the following sources. The workflow completed gracefully and all other gathered evidence was preserved.
          </p>
          <div className="divide-y divide-amber-900/40">
            {run.sourceFailures.map((f, i) => (
              <div key={i} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-semibold text-white">{getCompetitorName(f.competitorId)}:</span>{' '}
                  <span className="font-mono text-amber-400">{f.sourceUrl}</span>
                </div>
                <div className="text-amber-300/80 font-mono text-[11px]">{f.reason}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="mb-6 p-4 bg-slate-900/90 border border-slate-800 rounded-xl flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search titles, URLs, or excerpts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedCompId}
            onChange={(e) => setSelectedCompId(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Competitors</option>
            {run.competitors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
          >
            <option value="all">All Source Types</option>
            <option value="official_site">Official Site</option>
            <option value="pricing_page">Pricing Page</option>
            <option value="docs">Docs / Guides</option>
            <option value="review">Public Review</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      {/* Evidence Cards Grid */}
      {filteredEvidence.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/40 border border-slate-800 rounded-xl text-slate-400 text-sm">
          No evidence cards match the selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEvidence.map((ev) => (
            <div
              key={ev.id}
              onClick={() => onSelectEvidence(ev)}
              className="p-4 bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-xl transition cursor-pointer flex flex-col justify-between shadow-sm group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold group-hover:bg-emerald-500/20 transition">
                    {ev.id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 capitalize">
                      {ev.sourceType.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase">
                      {ev.provider}
                    </span>
                  </div>
                </div>

                <div className="text-xs text-emerald-300 font-semibold mb-1">
                  {getCompetitorName(ev.competitorId)}
                </div>

                <h3 className="text-sm font-semibold text-white line-clamp-2 mb-2 leading-snug">
                  {ev.sourceTitle}
                </h3>

                <div className="p-2.5 rounded bg-slate-950/70 border border-slate-800/80 mb-3">
                  <p className="text-xs text-slate-300 line-clamp-3 italic font-serif">
                    "{ev.excerpt}"
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-800/80">
                <span className="truncate max-w-[180px] font-mono">{ev.sourceUrl}</span>
                <span className="text-emerald-400 group-hover:underline">Inspect card →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
