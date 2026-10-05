import React from 'react';
import { ResearchRun } from '../types/index.js';
import { AlertTriangle, ArrowUpRight, RefreshCw, Sparkles } from 'lucide-react';
import { Button, CitationChip, Monogram, SectionHeader, StatusDot, hostOf } from './ui.js';

type Tab = 'evidence' | 'hypotheses' | 'report';

interface StepMatrixProps {
  run: ResearchRun;
  onSelectEvidenceById: (id: string) => void;
  onRerunResearch: () => void;
  onOpenTab: (tab: Tab) => void;
  isExecuting: boolean;
}

export const StepMatrix: React.FC<StepMatrixProps> = ({
  run,
  onSelectEvidenceById,
  onRerunResearch,
  onOpenTab,
  isExecuting,
}) => {
  const validation = run.citationValidation;
  const unknownCells = run.observations.filter((o) => o.status === 'not_found').length;

  const stats: Array<{ label: string; value: React.ReactNode; tone?: string; onClick?: () => void }> = [
    { label: 'Verbatim excerpts', value: run.evidence.length, onClick: () => onOpenTab('evidence') },
    {
      label: 'Claims cited',
      value: validation ? `${validation.verifiedClaimsCount}/${validation.totalClaimsCount}` : '—',
      tone: validation?.isValid ? 'text-ok' : 'text-bad',
    },
    { label: 'Unknown cells', value: unknownCells },
    { label: 'Hypotheses', value: run.hypotheses.length, onClick: () => onOpenTab('hypotheses') },
  ];

  const stripName = (statement: string, name: string) =>
    statement.startsWith(`${name}: `) ? statement.slice(name.length + 2) : statement;

  return (
    <div>
      <SectionHeader
        index="03"
        label="Comparison matrix"
        title={
          <>
            How they <span className="italic">stack up</span>
          </>
        }
        description="Every filled cell cites the exact excerpts it was drawn from. Hatched cells mean reviewed sources were silent, not that the feature is missing."
        actions={
          <Button variant="secondary" onClick={onRerunResearch} disabled={isExecuting}>
            <RefreshCw className={`h-4 w-4 ${isExecuting ? 'animate-spin' : ''}`} />
            Re-run research
          </Button>
        }
      />

      {/* Stats strip */}
      <div className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line shadow-soft md:grid-cols-4 animate-fade-up">
        {stats.map((s) => {
          const inner = (
            <>
              <div className="eyebrow">{s.label}</div>
              <div className={`mt-1 font-serif text-4xl ${s.tone || 'text-ink'}`}>{s.value}</div>
            </>
          );
          return s.onClick ? (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              className="bg-surface p-5 text-left transition hover:bg-raised cursor-pointer"
            >
              {inner}
            </button>
          ) : (
            <div key={s.label} className="bg-surface p-5">
              {inner}
            </div>
          );
        })}
      </div>

      {validation && !validation.isValid && (
        <div className="mb-6 rounded-2xl border border-bad/30 bg-bad/10 p-5 text-sm">
          <div className="flex items-center gap-2 font-medium text-ink">
            <AlertTriangle className="h-4 w-4 text-bad" />
            Some claims failed citation validation
          </div>
          <ul className="mt-2 space-y-1 font-mono text-xs text-sub">
            {validation.issues.map((issue, idx) => (
              <li key={idx}>
                [{issue.targetType}] {issue.targetDescription}: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {run.sourceFailures.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenTab('evidence')}
          className="mb-6 flex w-full items-center gap-2 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-left text-sm text-ink transition hover:border-warn/50 cursor-pointer"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-warn" />
          <span className="flex-1">
            {run.sourceFailures.length} source{run.sourceFailures.length === 1 ? '' : 's'} could not be retrieved. Results
            use everything else that was found.
          </span>
          <span className="text-xs text-sub">Details →</span>
        </button>
      )}

      {run.summary && (
        <figure className="mb-8 rounded-2xl border border-line bg-surface p-6 shadow-soft sm:p-8 animate-fade-up">
          <figcaption className="eyebrow mb-4 flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            Executive summary · AI-synthesized from cited evidence
          </figcaption>
          <blockquote className="font-serif text-lg leading-relaxed text-ink sm:text-2xl">{run.summary}</blockquote>
        </figure>
      )}

      {/* Matrix: stacked cards on phones */}
      <div className="space-y-4 md:hidden">
        {run.selectedDimensions.map((dimension) => (
          <section key={dimension} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
            <h3 className="border-b border-line px-4 py-3 text-sm font-medium capitalize text-ink">{dimension}</h3>
            {run.competitors.map((comp, i) => {
              const obs = run.observations.find((o) => o.competitorId === comp.id && o.dimension === dimension);
              const unknown = !obs || obs.status === 'not_found';
              return (
                <div key={comp.id} className={`border-b border-line px-4 py-4 last:border-b-0 ${unknown ? 'hatch' : ''}`}>
                  <div className="mb-2 flex items-center gap-2">
                    <Monogram name={comp.name} index={i} size="sm" />
                    <span className="text-sm font-medium text-ink">{comp.name}</span>
                    <span className="ml-auto">
                      <StatusDot status={unknown ? 'not_found' : obs!.status} />
                    </span>
                  </div>
                  {unknown ? (
                    <p className="text-sm text-faint">Not found in reviewed sources.</p>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-ink">{stripName(obs!.statement, comp.name)}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {obs!.evidenceIds.map((id) => (
                          <CitationChip key={id} id={id} onClick={() => onSelectEvidenceById(id)} />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>

      {/* Matrix: table from tablet up */}
      <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-soft animate-fade-up md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="sticky left-0 z-10 w-40 bg-surface px-5 py-4 align-bottom">
                <span className="eyebrow">Dimension</span>
              </th>
              {run.competitors.map((comp, i) => (
                <th key={comp.id} className="min-w-[280px] border-l border-line px-5 py-4 align-bottom font-normal">
                  <div className="flex items-center gap-3">
                    <Monogram name={comp.name} index={i} />
                    <div className="min-w-0">
                      <div className="truncate font-serif text-2xl leading-none text-ink">{comp.name}</div>
                      {comp.url && (
                        <a
                          href={comp.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-0.5 font-mono text-[11px] text-faint hover:text-accent"
                        >
                          {hostOf(comp.url)}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {run.selectedDimensions.map((dimension) => (
              <tr key={dimension} className="border-b border-line last:border-b-0">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-surface px-5 py-5 align-top text-sm font-medium capitalize text-ink"
                >
                  {dimension}
                </th>

                {run.competitors.map((comp) => {
                  const obs = run.observations.find((o) => o.competitorId === comp.id && o.dimension === dimension);

                  if (!obs || obs.status === 'not_found') {
                    return (
                      <td key={comp.id} className="hatch border-l border-line px-5 py-5 align-top">
                        <StatusDot status="not_found" />
                        <p className="mt-2 text-sm text-faint">Not found in reviewed sources.</p>
                      </td>
                    );
                  }

                  return (
                    <td key={comp.id} className="border-l border-line px-5 py-5 align-top">
                      <StatusDot status={obs.status} />
                      <p className="mt-2 text-sm leading-relaxed text-ink">{stripName(obs.statement, comp.name)}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-1">
                        {obs.evidenceIds.map((id) => (
                          <CitationChip key={id} id={id} onClick={() => onSelectEvidenceById(id)} />
                        ))}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-faint">
        <StatusDot status="supported" />
        <StatusDot status="partial" />
        <StatusDot status="not_found" />
        <span>Numbered chips open the source excerpt.</span>
      </div>
    </div>
  );
};
