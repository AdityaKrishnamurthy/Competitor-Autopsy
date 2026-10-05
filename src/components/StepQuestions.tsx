import React, { useState } from 'react';
import { ResearchQuestion, ResearchRun } from '../types/index.js';
import { Plus, X, ArrowRight, Loader2 } from 'lucide-react';
import { Button, SectionHeader } from './ui.js';

interface StepQuestionsProps {
  run: ResearchRun;
  initialQuestions: ResearchQuestion[];
  onApproveQuestions: (questions: ResearchQuestion[]) => Promise<void>;
  isLoading: boolean;
}

export const StepQuestions: React.FC<StepQuestionsProps> = ({
  run,
  initialQuestions,
  onApproveQuestions,
  isLoading,
}) => {
  const [questions, setQuestions] = useState<ResearchQuestion[]>(
    run.questions.length > 0 ? run.questions : initialQuestions
  );
  const [newDimension, setNewDimension] = useState('');
  const [newText, setNewText] = useState('');

  const handleTextChange = (id: string, text: string) => {
    setQuestions(questions.map((q) => (q.id === id ? { ...q, text } : q)));
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    setQuestions([
      ...questions,
      {
        id: `q_custom_${Date.now()}`,
        dimension: newDimension.trim() || 'custom',
        text: newText.trim(),
        competitorIds: run.competitors.map((c) => c.id),
      },
    ]);
    setNewText('');
    setNewDimension('');
  };

  return (
    <div className="mx-auto max-w-4xl">
      <SectionHeader
        index="02"
        label="Research plan"
        title={
          <>
            What should we <span className="italic">find out?</span>
          </>
        }
        description={`Each question is asked of all ${run.competitors.length} competitors so the answers stay comparable. Edit, remove or add questions. Nothing is researched until you approve.`}
      />

      <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft animate-fade-up">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="group grid grid-cols-[auto_1fr_auto] items-start gap-4 border-b border-line px-5 py-4 last:border-b-0 transition focus-within:bg-raised sm:grid-cols-[2rem_9rem_1fr_auto]"
          >
            <span className="pt-2 font-mono text-[11px] text-faint">{String(idx + 1).padStart(2, '0')}</span>
            <span className="hidden pt-1.5 sm:block">
              <span className="inline-block rounded-md bg-accent/10 px-2 py-1 text-xs font-medium capitalize text-accent">
                {q.dimension}
              </span>
            </span>
            <textarea
              rows={1}
              value={q.text}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              aria-label={`Question ${idx + 1}`}
              className="w-full resize-none [field-sizing:content] rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-ink transition hover:border-line focus:border-accent focus:bg-raised focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setQuestions(questions.filter((x) => x.id !== q.id))}
              disabled={questions.length <= 1}
              className="mt-1 flex h-8 w-8 items-center justify-center rounded-lg text-faint opacity-0 transition hover:bg-bad/10 hover:text-bad group-hover:opacity-100 focus:opacity-100 disabled:hidden cursor-pointer"
              title="Remove question"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}

        <form onSubmit={handleAddQuestion} className="flex flex-col gap-2 border-t border-dashed border-edge bg-bg/40 px-5 py-4 sm:flex-row">
          <input
            type="text"
            placeholder="Dimension (e.g. security)"
            value={newDimension}
            onChange={(e) => setNewDimension(e.target.value)}
            className="field sm:w-48"
          />
          <input
            type="text"
            placeholder="Add your own question…"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            className="field flex-1"
          />
          <Button type="submit" variant="secondary" disabled={!newText.trim()} className="h-[42px]">
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </form>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-sub">
          <span className="font-mono text-ink">{questions.length}</span> questions ×{' '}
          <span className="font-mono text-ink">{run.competitors.length}</span> competitors. Research takes about 1–3 minutes.
        </p>
        <Button
          variant="primary"
          size="lg"
          onClick={() => onApproveQuestions(questions)}
          disabled={isLoading || questions.length === 0}
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          Approve & run research
          {!isLoading && <ArrowRight className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
};
