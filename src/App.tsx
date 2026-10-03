import React, { useState } from 'react';
import { EvidenceRecord, ResearchQuestion, ResearchRun, ProviderType } from './types/index.js';
import { Header } from './components/Header.js';
import { StepSetup } from './components/StepSetup.js';
import { StepQuestions } from './components/StepQuestions.js';
import { StepEvidence } from './components/StepEvidence.js';
import { StepMatrix } from './components/StepMatrix.js';
import { StepHypotheses } from './components/StepHypotheses.js';
import { StepReport } from './components/StepReport.js';
import { EvidenceModal } from './components/EvidenceModal.js';
import { DemoGuideModal } from './components/DemoGuideModal.js';
import {
  Sparkles,
  Layers,
  Database,
  Grid,
  Lightbulb,
  FileText,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export default function App() {
  const [run, setRun] = useState<ResearchRun | null>(null);
  const [proposedQuestions, setProposedQuestions] = useState<ResearchQuestion[]>([]);
  const [activeTab, setActiveTab] = useState<
    'setup' | 'questions' | 'evidence' | 'matrix' | 'hypotheses' | 'report'
  >('setup');
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceRecord | null>(null);
  const [isDemoGuideOpen, setIsDemoGuideOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      // Create run
      const res = await fetch('/api/research-runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || errJson.message || 'Failed to initialize run');
      }

      const createdRun: ResearchRun = await res.json();
      setRun(createdRun);

      // Fetch default proposed questions
      const qRes = await fetch(`/api/research-runs/${createdRun.id}/questions/defaults`);
      if (!qRes.ok) throw new Error('Failed to fetch default research questions');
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
      // Save approved questions
      const qRes = await fetch(`/api/research-runs/${run.id}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions }),
      });

      if (!qRes.ok) {
        const errJson = await qRes.json();
        throw new Error(errJson.error || 'Failed to approve questions');
      }

      const updatedRun: ResearchRun = await qRes.json();
      setRun(updatedRun);

      // Execute research pipeline
      await executePipeline(updatedRun.id, false, false);
      setActiveTab('matrix');
    } catch (err: any) {
      setError(err.message || 'Failed to execute research pipeline');
    } finally {
      setIsLoading(false);
    }
  };

  const executePipeline = async (
    runId: string,
    simulateFailure: boolean,
    injectUncitedClaim: boolean
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const execRes = await fetch(`/api/research-runs/${runId}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulateFailure, injectUncitedClaim }),
      });

      if (!execRes.ok) {
        const errJson = await execRes.json();
        throw new Error(errJson.error || 'Pipeline execution failed');
      }

      const finalRun: ResearchRun = await execRes.json();
      setRun(finalRun);
    } catch (err: any) {
      setError(err.message || 'Execution failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectEvidenceById = (id: string) => {
    if (!run) return;
    const found = run.evidence.find((e) => e.id === id);
    if (found) {
      setSelectedEvidence(found);
    }
  };

  const resetAll = () => {
    setRun(null);
    setProposedQuestions([]);
    setActiveTab('setup');
    setError(null);
  };

  const navItems = [
    { id: 'setup', label: '1. Scope & Setup', icon: Sparkles, enabled: true },
    {
      id: 'questions',
      label: '2. Research Questions',
      icon: Layers,
      enabled: Boolean(run),
    },
    {
      id: 'matrix',
      label: '3. Comparison Matrix',
      icon: Grid,
      enabled: Boolean(run && run.observations.length > 0),
    },
    {
      id: 'evidence',
      label: `4. Evidence Cards (${run?.evidence.length || 0})`,
      icon: Database,
      enabled: Boolean(run && run.evidence.length > 0),
    },
    {
      id: 'hypotheses',
      label: `5. Opportunities (${run?.hypotheses.length || 0})`,
      icon: Lightbulb,
      enabled: Boolean(run && run.hypotheses.length > 0),
    },
    {
      id: 'report',
      label: '6. Report Brief',
      icon: FileText,
      enabled: Boolean(run && run.observations.length > 0),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Header
        run={run}
        onOpenDemoGuide={() => setIsDemoGuideOpen(true)}
        onReset={resetAll}
      />

      {/* Sub-navigation tabs */}
      {run && (
        <div className="border-b border-slate-800 bg-slate-900/40 backdrop-blur sticky top-16 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 overflow-x-auto py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  disabled={!item.enabled}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : item.enabled
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-600 cursor-not-allowed'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 pb-16">
        {isLoading && (
          <div className="max-w-xl mx-auto my-8 p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex items-center justify-center gap-3 text-emerald-400 text-sm shadow-xl animate-pulse">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Processing research pipeline & validating citations...</span>
          </div>
        )}

        {error && (
          <div className="max-w-4xl mx-auto my-4 p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-slate-400 hover:text-white text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'setup' && (
          <StepSetup
            onStartRun={handleStartRun}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'questions' && run && (
          <StepQuestions
            run={run}
            initialQuestions={proposedQuestions}
            onApproveQuestions={handleApproveQuestions}
            isLoading={isLoading}
            error={error}
          />
        )}

        {activeTab === 'matrix' && run && (
          <StepMatrix
            run={run}
            onSelectEvidenceById={handleSelectEvidenceById}
            onSimulateFailure={() => executePipeline(run.id, true, false)}
            onInjectUncitedClaim={() => executePipeline(run.id, false, true)}
            onRunResearchClean={() => executePipeline(run.id, false, false)}
            isExecuting={isLoading}
          />
        )}

        {activeTab === 'evidence' && run && (
          <StepEvidence
            run={run}
            onSelectEvidence={(ev) => setSelectedEvidence(ev)}
          />
        )}

        {activeTab === 'hypotheses' && run && (
          <StepHypotheses
            run={run}
            onSelectEvidenceById={handleSelectEvidenceById}
          />
        )}

        {activeTab === 'report' && run && <StepReport run={run} />}
      </main>

      {/* Evidence Provenance Modal */}
      <EvidenceModal
        evidence={selectedEvidence}
        onClose={() => setSelectedEvidence(null)}
      />

      {/* Loom Demo Assistant Checklist Modal */}
      <DemoGuideModal
        isOpen={isDemoGuideOpen}
        onClose={() => setIsDemoGuideOpen(false)}
        onLoadPreset={() => {
          handleStartRun({
            category: 'AI Code Review Agents',
            objective:
              'Compare pricing models, onboarding friction, and VCS integrations to identify gaps for mid-market teams',
            competitors: [
              { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
              { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
              { name: 'DevLens', url: 'https://devlens.fictional.test' },
            ],
            dimensions: [
              'audience',
              'positioning',
              'features',
              'pricing signals',
              'onboarding',
              'integrations',
              'differentiators',
            ],
            providerPreference: 'mock',
          });
        }}
        onSimulateFailure={() => {
          if (run) executePipeline(run.id, true, false);
        }}
        onInjectUncitedClaim={() => {
          if (run) executePipeline(run.id, false, true);
        }}
      />
    </div>
  );
}
