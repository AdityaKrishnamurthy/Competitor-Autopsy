import React from 'react';
import { ResearchRun, EvidenceRecord } from '../types/index.js';
import { ShieldCheck, AlertCircle, HelpCircle, CheckCircle, ExternalLink, Zap } from 'lucide-react';

interface StepMatrixProps {
  run: ResearchRun;
  onSelectEvidenceById: (id: string) => void;
  onSimulateFailure: () => void;
  onInjectUncitedClaim: () => void;
  onRunResearchClean: () => void;
  isExecuting: boolean;
}

export const StepMatrix: React.FC<StepMatrixProps> = ({
  run,
  onSelectEvidenceById,
  onSimulateFailure,
  onInjectUncitedClaim,
  onRunResearchClean,
  isExecuting,
}) => {
  const validation = run.citationValidation;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Step 3 of 5: Sourced Comparison Matrix</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Competitor Comparison Matrix
          </h1>
          <p className="text-xs text-slate-400">
            Compare competitors dimension-by-dimension. Unsupported claims are flagged; missing evidence remains strictly unknown.
          </p>
        </div>

        {/* Demo Interactive Actions Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onRunResearchClean}
            disabled={isExecuting}
            className="text-xs px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-medium transition disabled:opacity-50"
          >
            Clean Research Run
          </button>
          <button
            onClick={onSimulateFailure}
            disabled={isExecuting}
            className="text-xs px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 font-medium transition disabled:opacity-50"
            title="Loom demo: Show partial results resilience when source times out"
          >
            Simulate Timeout (T06)
          </button>
          <button
            onClick={onInjectUncitedClaim}
            disabled={isExecuting}
            className="text-xs px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 font-medium transition disabled:opacity-50"
            title="Loom demo: Demonstrate that uncited assertions trigger citation validator warnings"
          >
            Inject Uncited Claim (T08)
          </button>
        </div>
      </div>

      {/* Citation Validation Status Banner */}
      {validation && (
        <div
          className={`mb-6 p-4 rounded-xl border text-xs flex items-start gap-3 transition ${
            validation.isValid
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-200'
          }`}
        >
          {validation.isValid ? (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          )}

          <div className="flex-1">
            <div className="font-semibold text-sm flex items-center gap-2">
              <span>
                {validation.isValid
                  ? 'Citation Status: VERIFIED CLEAN (100% Traceability)'
                  : 'Citation Status: ATTENTION REQUIRED (Uncited Assertions Detected)'}
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700">
                {validation.verifiedClaimsCount} / {validation.totalClaimsCount} claims verified
              </span>
            </div>

            {validation.isValid ? (
              <p className="mt-1 text-emerald-300/80">
                All factual assertions across competitors and opportunity hypotheses map to valid evidence IDs. No unverified claims exist.
              </p>
            ) : (
              <div className="mt-2 space-y-1">
                <p className="text-rose-300 font-medium">
                  The following claims failed citation validation:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-rose-200/90 font-mono text-[11px]">
                  {validation.issues.map((issue, idx) => (
                    <li key={idx}>
                      [{issue.targetType}] {issue.targetDescription}: {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Comparison Matrix Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/90 shadow-2xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/80 text-xs uppercase tracking-wider text-slate-400">
              <th className="py-3.5 px-4 font-semibold w-44 shrink-0">Dimension</th>
              {run.competitors.map((comp) => (
                <th key={comp.id} className="py-3.5 px-4 font-semibold min-w-[260px]">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">{comp.name}</span>
                    {comp.url && (
                      <a
                        href={comp.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-emerald-400"
                        title={comp.url}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-xs">
            {run.selectedDimensions.map((dimension) => (
              <tr key={dimension} className="hover:bg-slate-800/40 transition">
                {/* Dimension Header */}
                <td className="py-4 px-4 font-semibold text-slate-300 capitalize align-top bg-slate-950/40">
                  <div className="flex items-center gap-1.5">
                    <span>{dimension}</span>
                  </div>
                </td>

                {/* Cells per competitor */}
                {run.competitors.map((comp) => {
                  const obs = run.observations.find(
                    (o) => o.competitorId === comp.id && o.dimension === dimension
                  );

                  if (!obs) {
                    return (
                      <td key={comp.id} className="py-4 px-4 text-slate-500 italic align-top">
                        No observation recorded
                      </td>
                    );
                  }

                  if (obs.status === 'not_found') {
                    return (
                      <td key={comp.id} className="py-4 px-4 align-top">
                        <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800/80">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono text-[10px] uppercase font-medium mb-1.5">
                            <HelpCircle className="w-3 h-3" />
                            <span>Not Found in Reviewed Sources</span>
                          </div>
                          <p className="text-slate-400 text-xs italic">
                            Reviewed sources did not contain explicit public assertions for this dimension.
                          </p>
                          <div className="text-[10px] text-slate-500 mt-1">
                            *Does not imply competitor lacks feature.
                          </div>
                        </div>
                      </td>
                    );
                  }

                  return (
                    <td key={comp.id} className="py-4 px-4 align-top">
                      <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition">
                        <div className="flex items-center gap-1.5 mb-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                              obs.status === 'supported'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {obs.status}
                          </span>
                        </div>

                        <p className="text-slate-200 text-xs leading-relaxed mb-3">
                          {obs.statement}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/60">
                          <span className="text-[10px] text-slate-500 uppercase font-mono">
                            Citations:
                          </span>
                          {obs.evidenceIds.map((id) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onSelectEvidenceById(id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-emerald-400 border border-slate-700 hover:border-emerald-500/40 text-[10px] font-mono font-medium transition cursor-pointer"
                              title="Click to view full evidence card and excerpt provenance"
                            >
                              <span>{id}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
