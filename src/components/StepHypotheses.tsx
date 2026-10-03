import React from 'react';
import { OpportunityHypothesis, ResearchRun } from '../types/index.js';
import { Lightbulb, ExternalLink, FlaskConical, AlertCircle, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface StepHypothesesProps {
  run: ResearchRun;
  onSelectEvidenceById: (id: string) => void;
}

export const StepHypotheses: React.FC<StepHypothesesProps> = ({ run, onSelectEvidenceById }) => {
  const getConfidenceBadge = (confidence: OpportunityHypothesis['confidence']) => {
    switch (confidence) {
      case 'high':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'medium':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'low':
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium mb-2">
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Step 4 of 5: Evidence-Linked Opportunities</span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Product Opportunity Hypotheses
        </h1>
        <p className="text-xs text-slate-400 mt-1 max-w-2xl">
          Derived from patterns and gaps identified in competitor evidence cards. Each opportunity is explicitly treated as an unproven hypothesis with listed assumptions and empirical experiments.
        </p>

        <div className="mt-3 p-3 bg-amber-950/30 border border-amber-800/50 rounded-xl text-xs text-amber-300/90 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Integrity Rule:</strong> Opportunities are NOT verified market truths or guaranteed product gaps. Demand must be tested through the proposed validation experiments.
          </div>
        </div>
      </div>

      {/* Hypotheses List */}
      <div className="space-y-6">
        {run.hypotheses.map((hyp, index) => (
          <div
            key={hyp.id}
            className="p-6 bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg relative overflow-hidden space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 font-mono text-xs flex items-center justify-center font-bold">
                  {index + 1}
                </span>
                <h3 className="text-base font-bold text-white tracking-tight">
                  {hyp.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">Confidence:</span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-mono uppercase font-semibold border ${getConfidenceBadge(
                    hyp.confidence
                  )}`}
                >
                  {hyp.confidence}
                </span>
              </div>
            </div>

            {/* Rationale */}
            <div>
              <div className="text-[11px] uppercase font-mono tracking-wider text-slate-400 mb-1">
                Evidence Rationale:
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {hyp.rationale}
              </p>
            </div>

            {/* Supporting Evidence Citations */}
            <div>
              <div className="text-[11px] uppercase font-mono tracking-wider text-slate-400 mb-1.5">
                Supporting Evidence IDs:
              </div>
              <div className="flex flex-wrap gap-2">
                {hyp.supportingEvidenceIds.map((id) => (
                  <button
                    key={id}
                    onClick={() => onSelectEvidenceById(id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-950 hover:bg-emerald-500/10 text-emerald-400 border border-slate-700 hover:border-emerald-500/40 text-xs font-mono font-medium transition cursor-pointer"
                    title="Click to view full evidence card and excerpt"
                  >
                    <span>{id}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                ))}
              </div>
            </div>

            {/* Assumptions */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-800/80 rounded-lg">
              <div className="text-[11px] uppercase font-mono tracking-wider text-amber-400/90 mb-1.5 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Explicit Assumptions (Must be true for hypothesis to hold):</span>
              </div>
              <ul className="list-disc pl-5 space-y-1 text-xs text-slate-300">
                {hyp.assumptions.map((assump, i) => (
                  <li key={i}>{assump}</li>
                ))}
              </ul>
            </div>

            {/* Validation Experiment */}
            <div className="p-3.5 bg-emerald-950/20 border border-emerald-800/40 rounded-lg">
              <div className="text-[11px] uppercase font-mono tracking-wider text-emerald-400 mb-1 flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Proposed Validation Experiment:</span>
              </div>
              <p className="text-xs text-emerald-200/90 leading-relaxed font-medium">
                {hyp.validationExperiment}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
