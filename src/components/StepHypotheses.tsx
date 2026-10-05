import React from 'react';
import { OpportunityHypothesis, ResearchRun } from '../types/index.js';
import { FlaskConical, Info } from 'lucide-react';
import { CitationChip, SectionHeader } from './ui.js';

interface StepHypothesesProps {
  run: ResearchRun;
  onSelectEvidenceById: (id: string) => void;
}

const CONFIDENCE_LEVEL: Record<OpportunityHypothesis['confidence'], number> = { low: 1, medium: 2, high: 3 };

const ConfidenceMeter: React.FC<{ confidence: OpportunityHypothesis['confidence'] }> = ({ confidence }) => {
  const level = CONFIDENCE_LEVEL[confidence];
  return (
    <div className="flex items-center gap-2" title={`${confidence} confidence`}>
      <div className="flex items-end gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={`w-1.5 rounded-sm ${bar <= level ? 'bg-accent' : 'bg-line'}`}
            style={{ height: `${6 + bar * 4}px` }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] uppercase tracking-wider text-sub">{confidence} confidence</span>
    </div>
  );
};

export const StepHypotheses: React.FC<StepHypothesesProps> = ({ run, onSelectEvidenceById }) => {
  return (
    <div className="mx-auto max-w-4xl">
      <SectionHeader
        index="05"
        label="Opportunities"
        title={
          <>
            Where the <span className="italic">openings</span> might be
          </>
        }
        description="Hypotheses drawn from patterns in the evidence. None of them is a verified market gap. Each lists what must be true and how to test it cheaply."
      />

      <div className="mb-8 flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-sub">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        Treat these as starting points for discovery, not conclusions. Demand has not been measured.
      </div>

      <ol className="space-y-6">
        {run.hypotheses.map((hyp, index) => (
          <li
            key={hyp.id}
            className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft animate-fade-up"
            style={{ animationDelay: `${index * 60}ms` }}
          >
            <div className="grid gap-6 p-6 sm:grid-cols-[4rem_1fr] sm:p-8">
              <span className="font-serif text-6xl leading-none text-accent/80">{index + 1}</span>
              <div>
                <ConfidenceMeter confidence={hyp.confidence} />
                <h3 className="mt-3 font-serif text-3xl leading-tight text-ink">
                  {hyp.title.replace(/^hypothesis:\s*/i, '')}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-sub">{hyp.rationale}</p>
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="eyebrow mr-1">Evidence</span>
                  {hyp.supportingEvidenceIds.map((id) => (
                    <CitationChip key={id} id={id} onClick={() => onSelectEvidenceById(id)} />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid border-t border-line md:grid-cols-2">
              <div className="p-6 sm:px-8">
                <div className="eyebrow mb-3">Must be true</div>
                <ul className="space-y-2.5">
                  {hyp.assumptions.map((a, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink">
                      <span className="mt-1.5 h-3 w-3 shrink-0 rounded-[4px] border border-edge" />
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-line bg-accent/[0.05] p-6 sm:px-8 md:border-l md:border-t-0">
                <div className="eyebrow mb-3 flex items-center gap-1.5 text-accent">
                  <FlaskConical className="h-3.5 w-3.5" />
                  Test it
                </div>
                <p className="text-sm leading-relaxed text-ink">{hyp.validationExperiment}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};
