import React, { useState } from 'react';
import { Plus, Trash2, Sparkles, ArrowRight, AlertCircle, Globe, Layers } from 'lucide-react';
import { DEFAULT_DIMENSIONS, ProviderType } from '../types/index.js';

interface StepSetupProps {
  onStartRun: (data: {
    category: string;
    objective: string;
    competitors: Array<{ name: string; url?: string }>;
    dimensions: string[];
    providerPreference: ProviderType;
  }) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const StepSetup: React.FC<StepSetupProps> = ({ onStartRun, isLoading, error }) => {
  const [category, setCategory] = useState('AI Code Review Agents');
  const [objective, setObjective] = useState(
    'Compare pricing models, onboarding friction, and VCS integrations to identify gaps for mid-market teams'
  );
  const [competitors, setCompetitors] = useState<Array<{ name: string; url?: string }>>([
    { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
    { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
    { name: 'DevLens', url: 'https://devlens.fictional.test' },
  ]);
  const [dimensions, setDimensions] = useState<string[]>([...DEFAULT_DIMENSIONS]);
  const [providerPreference, setProviderPreference] = useState<ProviderType>('mock');

  const handleAddCompetitor = () => {
    if (competitors.length < 3) {
      setCompetitors([...competitors, { name: '', url: '' }]);
    }
  };

  const handleRemoveCompetitor = (index: number) => {
    if (competitors.length > 2) {
      setCompetitors(competitors.filter((_, i) => i !== index));
    }
  };

  const handleCompetitorChange = (index: number, field: 'name' | 'url', val: string) => {
    const updated = [...competitors];
    updated[index][field] = val;
    setCompetitors(updated);
  };

  const toggleDimension = (dim: string) => {
    if (dimensions.includes(dim)) {
      if (dimensions.length > 1) {
        setDimensions(dimensions.filter((d) => d !== dim));
      }
    } else {
      setDimensions([...dimensions, dim]);
    }
  };

  const loadPreset = (presetType: 'code-review' | 'video-messaging') => {
    if (presetType === 'code-review') {
      setCategory('AI Code Review Agents');
      setObjective(
        'Compare pricing models, onboarding friction, and VCS integrations to identify gaps for mid-market teams'
      );
      setCompetitors([
        { name: 'PrismReview', url: 'https://prismreview.fictional.test' },
        { name: 'CodeSnip AI', url: 'https://codesnip.fictional.test' },
        { name: 'DevLens', url: 'https://devlens.fictional.test' },
      ]);
      setDimensions([...DEFAULT_DIMENSIONS]);
      setProviderPreference('mock');
    } else {
      setCategory('Async Video Messaging');
      setObjective('Identify team pricing thresholds and developer tool integrations');
      setCompetitors([
        { name: 'LoomStream', url: 'https://loomstream.fictional.test' },
        { name: 'VibeClip', url: 'https://vibeclip.fictional.test' },
      ]);
      setDimensions(['audience', 'positioning', 'pricing signals', 'integrations']);
      setProviderPreference('mock');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartRun({
      category: category.trim(),
      objective: objective.trim(),
      competitors: competitors.map((c) => ({
        name: c.name.trim(),
        url: c.url?.trim() || undefined,
      })),
      dimensions,
      providerPreference,
    });
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      {/* Banner */}
      <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Step 1 of 5: Research Scope & Competitors</span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Define Competitor Research Scope
            </h1>
            <p className="text-sm text-slate-400 mt-1 max-w-xl">
              Enter your target category, research goal, and 2 to 3 competitor names. We anchor all claims to verifiable source cards with traceable citations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadPreset('code-review')}
              className="text-xs px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-medium transition"
            >
              Load AI PR Reviewers Preset (PRD Demo)
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
          <div>
            <div className="font-semibold">Validation Error</div>
            <div>{error}</div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Category & Objective */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Market Category <span className="text-emerald-400">*</span>
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. AI Code Review Agents, Developer Analytics, Note Taking"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Research Objective <span className="text-emerald-400">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g. Compare pricing models, onboarding friction, and integrations to identify product opportunities"
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-emerald-500 transition"
            />
          </div>
        </div>

        {/* Competitors (2 to 3) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Competitors (2 to 3) <span className="text-emerald-400">*</span>
              </label>
              <p className="text-xs text-slate-400">
                Provide competitor names and optional public URLs (safe HTTP/HTTPS only).
              </p>
            </div>
            {competitors.length < 3 && (
              <button
                type="button"
                onClick={handleAddCompetitor}
                className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Competitor</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {competitors.map((comp, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 bg-slate-950/70 border border-slate-800 rounded-lg"
              >
                <div className="flex items-center gap-2 shrink-0 text-xs font-mono text-slate-400 w-24">
                  <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-[10px] text-white">
                    {idx + 1}
                  </span>
                  <span>Comp {idx + 1}</span>
                </div>

                <input
                  type="text"
                  required
                  placeholder="Competitor Name (e.g. PrismReview)"
                  value={comp.name}
                  onChange={(e) => handleCompetitorChange(idx, 'name', e.target.value)}
                  className="flex-1 px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500"
                />

                <div className="flex-1 flex items-center relative">
                  <Globe className="w-3.5 h-3.5 absolute left-3 text-slate-500" />
                  <input
                    type="url"
                    placeholder="https://example.fictional.test"
                    value={comp.url || ''}
                    onChange={(e) => handleCompetitorChange(idx, 'url', e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-sm text-white focus:outline-none focus:border-emerald-500 font-mono text-xs"
                  />
                </div>

                {competitors.length > 2 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCompetitor(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-400 rounded hover:bg-rose-950/30 transition shrink-0"
                    title="Remove competitor"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Dimensions */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-3">
            <Layers className="w-4 h-4 text-emerald-400" />
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Comparison Dimensions ({dimensions.length} selected)
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_DIMENSIONS.map((dim) => {
              const selected = dimensions.includes(dim);
              return (
                <button
                  type="button"
                  key={dim}
                  onClick={() => toggleDimension(dim)}
                  className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition capitalize ${
                    selected
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {dim} {selected && '✓'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Provider Mode Selection */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Research Provider Mode
            </div>
            <p className="text-xs text-slate-400">
              Mock provider uses deterministic fictional fixtures (offline, zero API keys required).
            </p>
          </div>

          <div className="flex items-center gap-2 p-1 bg-slate-950 border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setProviderPreference('mock')}
              className={`text-xs px-3 py-1.5 rounded-md font-medium transition ${
                providerPreference === 'mock'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Deterministic Mock
            </button>
            <button
              type="button"
              onClick={() => setProviderPreference('live')}
              className={`text-xs px-3 py-1.5 rounded-md font-medium transition ${
                providerPreference === 'live'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live Search (API Key)
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 cursor-pointer"
          >
            <span>{isLoading ? 'Creating Scope...' : 'Initialize & Propose Questions'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
