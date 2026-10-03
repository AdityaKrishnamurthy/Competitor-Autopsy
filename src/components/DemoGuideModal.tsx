import React from 'react';
import { X, CheckCircle, Video, ArrowRight, AlertTriangle, ShieldCheck } from 'lucide-react';

interface DemoGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadPreset: () => void;
  onSimulateFailure: () => void;
  onInjectUncitedClaim: () => void;
}

export const DemoGuideModal: React.FC<DemoGuideModalProps> = ({
  isOpen,
  onClose,
  onLoadPreset,
  onSimulateFailure,
  onInjectUncitedClaim,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-3">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Loom Demo Guide (5–7 Minutes)</h2>
            <p className="text-xs text-slate-400">Step-by-step checklist matching DEMO_SCRIPT.md</p>
          </div>
        </div>

        <div className="space-y-3 mt-4 text-sm">
          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300 flex items-center gap-2">
              <span>Step 1. The Core Problem</span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              "Competitor research typically contaminates facts with assumptions. Competitor Autopsy enforces strict traceability: facts cite sources, unknowns stay unknown, and opportunities are labeled hypotheses."
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300 flex items-center justify-between">
              <span>Step 2. Category, Objective & 3 Competitors</span>
              <button
                onClick={() => {
                  onLoadPreset();
                  onClose();
                }}
                className="text-xs px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
              >
                1-Click Load 3 Fictional Competitors
              </button>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Load PrismReview, CodeSnip AI, and DevLens. Note that mock provider and deterministic fixtures are clearly labeled.
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300">Step 3 & 4. Review Questions & Run Research</div>
            <p className="text-xs text-slate-300 mt-1">
              Review atomic questions per dimension. The UI does not imply research has occurred until approved and executed.
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300">Step 5 & 6. Traceability & Unknowns in Matrix</div>
            <p className="text-xs text-slate-300 mt-1">
              Click any citation badge in the matrix to open its evidence card and exact excerpt. Highlight that DevLens pricing is marked <strong>Not Found in Reviewed Sources</strong> rather than falsely claiming absence.
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300">Step 7. Opportunity Hypotheses</div>
            <p className="text-xs text-slate-300 mt-1">
              Show the 3 evidence-linked hypotheses, each including explicit assumptions, confidence ratings, and validation experiments.
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-emerald-300">Step 8. Citation Check & Markdown Export</div>
            <p className="text-xs text-slate-300 mt-1">
              Verify clean citation status (100% verified) and preview/export the full Markdown brief.
            </p>
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg border border-slate-700/60">
            <div className="font-semibold text-amber-300 flex items-center justify-between">
              <span>Step 9. Demo Seeded Failure or Uncited Claim</span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onSimulateFailure();
                    onClose();
                  }}
                  className="text-xs px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40"
                >
                  Simulate Timeout
                </button>
                <button
                  onClick={() => {
                    onInjectUncitedClaim();
                    onClose();
                  }}
                  className="text-xs px-2 py-1 rounded bg-rose-600/30 hover:bg-rose-600/50 text-rose-300 border border-rose-500/40"
                >
                  Inject Uncited Claim
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Demonstrates that a provider timeout preserves partial results without crashing, and citation validator immediately flags unsupported factual assertions.
            </p>
          </div>

          <div className="p-3 bg-emerald-950/40 rounded-lg border border-emerald-800/60 text-xs text-emerald-300">
            <div className="font-semibold mb-1 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Loom Closing Remark:
            </div>
            “The differentiator is traceability: facts link to sources, missing information stays unknown, and product opportunities are hypotheses—not proven truths.”
          </div>
        </div>
      </div>
    </div>
  );
};
