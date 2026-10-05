import { useCallback, useEffect, useState } from 'react';
import { EvidenceRecord, ResearchQuestion, ResearchRun, ProviderType } from './types/index.js';
import { Header } from './components/Header.js';
import { StepSetup } from './components/StepSetup.js';
import { StepQuestions } from './components/StepQuestions.js';
import { StepEvidence } from './components/StepEvidence.js';
import { StepMatrix } from './components/StepMatrix.js';
import { StepHypotheses } from './components/StepHypotheses.js';
import { StepReport } from './components/StepReport.js';
import { EvidenceModal } from './components/EvidenceModal.js';
import { ResearchProgress } from './components/ResearchProgress.js';
import { HistoryDrawer } from './components/HistoryDrawer.js';
import { Monogram } from './components/ui.js';
import { AlertCircle, Check, Lock, X } from 'lucide-react';

type Tab = 'setup' | 'questions' | 'matrix' | 'evidence' | 'hypotheses' | 'report';

export default function App() {
  const [run, setRun] = useState<ResearchRun | null>(null);
  const [proposedQuestions, setProposedQuestions] = useState<ResearchQuestion[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('setup');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const closeHistory = useCallback(() => setIsHistoryOpen(false), []);

  useEffect(() => {
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => setAiConfigured(cfg ? Boolean(cfg.aiConfigured) : null))
      .catch(() => setAiConfigured(null));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // 1. Initialize run and propose questions
  const handleStartRun = async (data: {
    category: string;
    objective: string;
    competitors: Array<{ name: string; url?: string }>;
    dimensions: string[];
    providerPreference: ProviderType;
  }) => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/research-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const issues = Array.isArray(errJson.issues)
          ? errJson.issues.map((i: { message: string }) => i.message).join(' ')
          : '';
        throw new Error(issues || errJson.error || 'Failed to create the research case');
      }

      const createdRun: ResearchRun = await res.json();
      setRun(createdRun);

      const qRes = await fetch(`/api/research-runs/${createdRun.id}/questions/defaults`);
      if (!qRes.ok) throw new Error('Failed to propose research questions');
      const qData = await qRes.json();
      setProposedQuestions(qData.questions);

      setActiveTab('questions');
    } catch (err: any) {
      setError(err.message || 'An error occurred during setup');
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Approve questions and execute research
  const handleApproveQuestions = async (questions: ResearchQuestion[]) => {
    if (!run) return;
    setIsLoading(true);
    setError(null);

    try {
      const qRes = await fetch(`/api/research-runs/${run.id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions }),
      });

      if (!qRes.ok) {
        const errJson = await qRes.json().catch(() => ({}));
        throw new Error(errJson.error || 'Failed to approve questions');
      }

      const updatedRun: ResearchRun = await qRes.json();
      setRun(updatedRun);

      const ok = await executePipeline(updatedRun.id);
      if (ok) setActiveTab('matrix');
    } catch (err: any) {
      setError(err.message || 'Failed to execute research');
    } finally {
      setIsLoading(false);
    }
  };

  const executePipeline = async (runId: string): Promise<boolean> => {
    setIsLoading(true);
    setIsResearching(true);
    setError(null);

    try {
      const execRes = await fetch(`/api/research-runs/${runId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!execRes.ok) {
        const errJson = await execRes.json().catch(() => ({}));
        throw new Error(errJson.error || 'Research execution failed');
      }

      const finalRun: ResearchRun = await execRes.json();
      setRun(finalRun);
      if (finalRun.evidence.length === 0) {
        setError(
          'No public evidence could be retrieved for these competitors. Check the names or URLs and try again; source warnings are listed under Evidence.'
        );
      }
      return true;
    } catch (err: any) {
      setError(err.message || 'Execution failed');
      return false;
    } finally {
      setIsLoading(false);
      setIsResearching(false);
    }
  };

  // Reopen a saved case with its full matrix, evidence, hypotheses and report
  const openCase = async (id: string) => {
    if (isResearching) throw new Error('Wait for the current research to finish first.');
    const res = await fetch(`/api/cases/${id}`);
    if (!res.ok) throw new Error('Could not open this case');
    const saved: ResearchRun = await res.json();
    setRun(saved);
    setProposedQuestions(saved.questions);
    setSelectedEvidence(null);
    setError(null);
    setActiveTab(saved.observations.length > 0 ? 'matrix' : 'questions');
  };

  const handleSelectEvidenceById = (id: string) => {
    const found = run?.evidence.find((e) => e.id === id);
    if (found) setSelectedEvidence(found);
  };

  const resetAll = () => {
    setRun(null);
    setProposedQuestions([]);
    setActiveTab('setup');
    setError(null);
  };

  const researched = Boolean(run && run.observations.length > 0);
  const navItems: Array<{ id: Tab; label: string; count?: number; enabled: boolean; done: boolean }> = [
    { id: 'setup', label: 'Scope', enabled: !run, done: Boolean(run) },
    { id: 'questions', label: 'Questions', count: run?.questions.length || proposedQuestions.length, enabled: Boolean(run), done: researched },
    { id: 'matrix', label: 'Matrix', enabled: researched, done: false },
    { id: 'evidence', label: 'Evidence', count: run?.evidence.length, enabled: Boolean(run && run.evidence.length > 0), done: false },
    { id: 'hypotheses', label: 'Hypotheses', count: run?.hypotheses.length, enabled: Boolean(run && run.hypotheses.length > 0), done: false },
    { id: 'report', label: 'Report', enabled: researched, done: false },
  ];

  const errorBanner = error && activeTab !== 'setup' && (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-bad/30 bg-bad/10 p-4 text-sm text-ink animate-fade-up">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bad" />
      <span className="flex-1">{error}</span>
      <button onClick={() => setError(null)} className="text-sub hover:text-ink cursor-pointer" aria-label="Dismiss">
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  const content = (
    <>
      {isResearching && run ? (
        <ResearchProgress run={run} />
      ) : (
        <>
          {errorBanner}
          {activeTab === 'questions' && run && (
            <StepQuestions
              key={run.id}
              run={run}
              initialQuestions={proposedQuestions}
              onApproveQuestions={handleApproveQuestions}
              isLoading={isLoading}
            />
          )}
          {activeTab === 'matrix' && run && (
            <StepMatrix
              run={run}
              onSelectEvidenceById={handleSelectEvidenceById}
              onRerunResearch={() => executePipeline(run.id)}
              onOpenTab={(tab) => setActiveTab(tab)}
              isExecuting={isLoading}
            />
          )}
          {activeTab === 'evidence' && run && (
            <StepEvidence run={run} onSelectEvidence={(ev) => setSelectedEvidence(ev)} />
          )}
          {activeTab === 'hypotheses' && run && (
            <StepHypotheses run={run} onSelectEvidenceById={handleSelectEvidenceById} />
          )}
          {activeTab === 'report' && run && <StepReport run={run} />}
        </>
      )}
    </>
  );

  return (
    <div className="grain flex min-h-screen flex-col">
      <Header run={run} onReset={resetAll} onOpenHistory={() => setIsHistoryOpen(true)} />

      {!run ? (
        <main className="flex-1">
          <StepSetup onStartRun={handleStartRun} isLoading={isLoading} error={error} aiConfigured={aiConfigured} />
        </main>
      ) : (
        <div className="mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
          {/* Case file rail */}
          <aside className="border-b border-line lg:border-b-0 lg:border-r">
            <div className="lg:sticky lg:top-16 lg:p-6">
              <div className="hidden lg:block">
                <div className="eyebrow mb-2">Case file</div>
                <div className="font-serif text-2xl leading-tight text-ink">{run.category}</div>
                <div className="mt-4 space-y-2">
                  {run.competitors.map((c, i) => (
                    <div key={c.id} className="flex items-center gap-2 text-sm text-sub">
                      <Monogram name={c.name} index={i} size="sm" />
                      <span className="truncate">{c.name}</span>
                    </div>
                  ))}
                </div>
                <div className="my-6 h-px bg-line" />
              </div>

              <nav className="flex gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:flex-col lg:overflow-visible lg:p-0">
                {navItems.map((item, i) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!item.enabled || isResearching}
                      onClick={() => setActiveTab(item.id)}
                      className={`group flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition cursor-pointer disabled:cursor-not-allowed ${
                        isActive
                          ? 'bg-ink/[0.06] text-ink'
                          : item.enabled
                          ? 'text-sub hover:bg-ink/[0.04] hover:text-ink'
                          : 'text-faint/70'
                      }`}
                    >
                      <span className={`font-mono text-[11px] ${isActive ? 'text-accent' : 'text-faint'}`}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="font-medium">{item.label}</span>
                      <span className="ml-auto hidden items-center lg:flex">
                        {item.done ? (
                          <Check className="h-3.5 w-3.5 text-ok" />
                        ) : !item.enabled ? (
                          <Lock className="h-3 w-3 text-faint/60" />
                        ) : item.count !== undefined ? (
                          <span className="font-mono text-[11px] text-faint">{item.count}</span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {researched && run.citationValidation && (
                <div className="mt-6 hidden rounded-xl border border-line bg-surface p-4 lg:block">
                  <div className="eyebrow mb-2">Citation integrity</div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-serif text-3xl text-ink">
                      {run.citationValidation.verifiedClaimsCount}/{run.citationValidation.totalClaimsCount}
                    </span>
                    <span className="text-xs text-sub">claims cited</span>
                  </div>
                  <div className={`mt-1 text-xs ${run.citationValidation.isValid ? 'text-ok' : 'text-bad'}`}>
                    {run.citationValidation.isValid ? 'All citations resolve to evidence' : 'Some claims need attention'}
                  </div>
                </div>
              )}
            </div>
          </aside>

          <main className="min-w-0 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{content}</main>
        </div>
      )}

      <HistoryDrawer isOpen={isHistoryOpen} activeRunId={run?.id} onClose={closeHistory} onOpenCase={openCase} />

      <EvidenceModal
        evidence={selectedEvidence}
        competitorName={run?.competitors.find((c) => c.id === selectedEvidence?.competitorId)?.name}
        onClose={() => setSelectedEvidence(null)}
      />
    </div>
  );
}
