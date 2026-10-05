import React, { useState } from 'react';
import { Plus, X, ArrowRight, AlertCircle, Loader2, Quote, CircleDashed, FlaskConical } from 'lucide-react';
import { DEFAULT_DIMENSIONS, ProviderType } from '../types/index.js';
import { Button } from './ui.js';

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
  aiConfigured: boolean | null;
}

const PRINCIPLES = [
  {
    icon: Quote,
    title: 'Verbatim or nothing',
    body: 'Every claim cites a quote that literally appears on the source page. Paraphrased or invented quotes are discarded.',
  },
  {
    icon: CircleDashed,
    title: 'Unknown is not absent',
    body: 'If reviewed sources are silent, the cell says so. Silence is never reported as a missing feature.',
  },
  {
    icon: FlaskConical,
    title: 'Hypotheses, not verdicts',
    body: 'Opportunities ship with their assumptions and a concrete experiment to test them.',
  },
];

export const StepSetup: React.FC<StepSetupProps> = ({ onStartRun, isLoading, error, aiConfigured }) => {
  const [category, setCategory] = useState('');
  const [objective, setObjective] = useState('');
  const [competitors, setCompetitors] = useState<Array<{ name: string; url?: string }>>([
    { name: '', url: '' },
    { name: '', url: '' },
  ]);
  const [dimensions, setDimensions] = useState<string[]>([...DEFAULT_DIMENSIONS]);

  const handleCompetitorChange = (index: number, field: 'name' | 'url', val: string) => {
    setCompetitors(competitors.map((c, i) => (i === index ? { ...c, [field]: val } : c)));
  };

  const toggleDimension = (dim: string) => {
    if (dimensions.includes(dim)) {
      if (dimensions.length > 1) setDimensions(dimensions.filter((d) => d !== dim));
    } else {
      setDimensions(DEFAULT_DIMENSIONS.filter((d) => d === dim || dimensions.includes(d)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartRun({
      category: category.trim(),
      objective: objective.trim(),
      competitors: competitors.map((c) => {
        let url = c.url?.trim() || undefined;
        if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
        return { name: c.name.trim(), url };
      }),
      dimensions,
      providerPreference: 'live',
    });
  };

  return (
    <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-12 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] lg:gap-16 lg:px-8 lg:py-20">
      {/* Hero */}
      <section className="animate-fade-up">
        <div className="eyebrow mb-5 flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Evidence-first competitor research
        </div>
        <h1 className="font-serif text-5xl leading-[0.98] tracking-tight text-ink sm:text-6xl xl:text-7xl">
          Dissect the competition.
          <br />
          <span className="italic text-accent">Cite everything.</span>
        </h1>
        <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-sub">
          Name two or three competitors. We search the web, read their public pages, and build a comparison
          matrix where every cell points back to the exact sentence it came from.
        </p>

        <div className="mt-10 space-y-6 border-t border-line pt-8">
          {PRINCIPLES.map(({ icon: Icon, title, body }, i) => (
            <div key={title} className="flex gap-4">
              <span className="font-mono text-[11px] text-faint pt-1">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <div className="flex items-center gap-2 font-medium text-ink">
                  <Icon className="h-4 w-4 text-accent" />
                  {title}
                </div>
                <p className="mt-1 max-w-md text-sm leading-relaxed text-sub">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Intake form */}
      <section className="animate-fade-up [animation-delay:80ms]">
        <form onSubmit={handleSubmit} className="rounded-3xl border border-line bg-surface p-6 shadow-lift sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="eyebrow">New case</div>
              <div className="mt-1 font-serif text-3xl text-ink">Case intake</div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                aiConfigured === false ? 'border-warn/30 bg-warn/10 text-warn' : 'border-ok/30 bg-ok/10 text-ok'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${aiConfigured === false ? 'bg-warn' : 'bg-ok'}`} />
              {aiConfigured === false ? 'AI offline' : 'Live web research'}
            </span>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-bad/30 bg-bad/10 p-3.5 text-sm text-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-bad" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-5">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-ink">Market category</span>
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Project management software"
                className="field"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-ink">What do you want to learn?</span>
              <textarea
                required
                rows={2}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Compare pricing and integrations to find openings for small product teams"
                className="field resize-none"
              />
            </label>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[13px] font-medium text-ink">Competitors</span>
                <span className="text-xs text-faint">{competitors.length} of 3 · website optional</span>
              </div>
              <div className="space-y-2">
                {competitors.map((comp, idx) => (
                  <div key={idx} className="group flex items-center gap-2">
                    <span className="w-5 shrink-0 font-mono text-[11px] text-faint">{String(idx + 1).padStart(2, '0')}</span>
                    <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-[1fr_1.15fr]">
                      <input
                        type="text"
                        required
                        placeholder={['Linear', 'Asana', 'ClickUp'][idx]}
                        value={comp.name}
                        onChange={(e) => handleCompetitorChange(idx, 'name', e.target.value)}
                        className="field"
                        aria-label={`Competitor ${idx + 1} name`}
                      />
                      <input
                        type="text"
                        inputMode="url"
                        placeholder="website.com"
                        value={comp.url || ''}
                        onChange={(e) => handleCompetitorChange(idx, 'url', e.target.value)}
                        className="field font-mono text-[13px]"
                        aria-label={`Competitor ${idx + 1} website`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setCompetitors(competitors.filter((_, i) => i !== idx))}
                      disabled={competitors.length <= 2}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition hover:bg-bad/10 hover:text-bad disabled:invisible cursor-pointer"
                      aria-label="Remove competitor"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
              {competitors.length < 3 && (
                <button
                  type="button"
                  onClick={() => setCompetitors([...competitors, { name: '', url: '' }])}
                  className="mt-2 ml-7 inline-flex items-center gap-1.5 text-[13px] font-medium text-sub transition hover:text-accent cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add a third competitor
                </button>
              )}
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[13px] font-medium text-ink">Compare on</span>
                <span className="text-xs text-faint">{dimensions.length} dimensions</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEFAULT_DIMENSIONS.map((dim) => {
                  const selected = dimensions.includes(dim);
                  return (
                    <button
                      type="button"
                      key={dim}
                      onClick={() => toggleDimension(dim)}
                      aria-pressed={selected}
                      className={`rounded-full border px-3 py-1.5 text-[13px] capitalize transition cursor-pointer ${
                        selected
                          ? 'border-ink bg-ink text-bg'
                          : 'border-line bg-raised text-sub hover:border-edge hover:text-ink'
                      }`}
                    >
                      {dim}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {aiConfigured === false && (
            <p className="mt-5 rounded-xl border border-warn/30 bg-warn/10 p-3 text-xs leading-relaxed text-ink">
              GROQ_API_KEY is not set, so web search is off. Add a website for every competitor and research will
              read those pages directly.
            </p>
          )}

          <div className="mt-7 flex flex-col-reverse items-stretch gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-faint">Next: review the research questions before anything runs.</span>
            <Button type="submit" variant="primary" size="lg" disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isLoading ? 'Opening case…' : 'Open case'}
              {!isLoading && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
};
