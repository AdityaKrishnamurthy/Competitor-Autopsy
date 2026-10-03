import React, { useState } from 'react';
import { ResearchQuestion, ResearchRun } from '../types/index.js';
import { Plus, Trash2, CheckCircle2, ArrowRight, HelpCircle, Layers, ShieldAlert } from 'lucide-react';

interface StepQuestionsProps {
  run: ResearchRun;
  initialQuestions: ResearchQuestion[];
  onApproveQuestions: (questions: ResearchQuestion[]) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const StepQuestions: React.FC<StepQuestionsProps> = ({
  run,
  initialQuestions,
  onApproveQuestions,
  isLoading,
  error,
}) => {
  const [questions, setQuestions] = useState<ResearchQuestion[]>(initialQuestions);
  const [newDimension, setNewDimension] = useState('');
  const [newText, setNewText] = useState('');

  const handleTextChange = (id: string, text: string) => {
    setQuestions(questions.map((q) => (q.id === id ? { ...q, text } : q)));
  };

  const handleDelete = (id: string) => {
    if (questions.length > 1) {
      setQuestions(questions.filter((q) => q.id !== id));
    }
  };

  const handleAddQuestion = () => {
    if (!newText.trim()) return;
    const dimension = newDimension.trim() || 'custom';
    const newQ: ResearchQuestion = {
      id: `q_custom_${Date.now()}`,
      dimension,
      text: newText.trim(),
      competitorIds: run.competitors.map((c) => c.id),
    };
    setQuestions([...questions, newQ]);
    setNewText('');
    setNewDimension('');
  };

  const handleApprove = () => {
    onApproveQuestions(questions);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/40 border border-slate-800 shadow-xl">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-medium mb-3">
          <Layers className="w-3.5 h-3.5" />
          <span>Step 2 of 5: Research Question Planner</span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Review & Approve Research Questions
        </h1>
        <p className="text-sm text-slate-400 mt-1 max-w-2xl">
          Questions must be comparable and atomic across all competitors. You can edit, remove, or add new questions before research begins.
        </p>

        <div className="mt-4 flex items-center gap-2 p-2.5 bg-slate-950/60 border border-slate-800 rounded-lg text-xs text-slate-300">
          <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong>Working Rule:</strong> Research has not occurred yet. All evidence and matrix cells remain empty until approved and executed.
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Questions list */}
      <div className="space-y-4 mb-8">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="p-4 bg-slate-900/90 border border-slate-800 rounded-xl transition hover:border-slate-700 space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                  #{idx + 1}
                </span>
                <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-semibold">
                  {q.dimension}
                </span>
                <span className="text-xs text-slate-400">
                  Applies to all {q.competitorIds.length} competitors
                </span>
              </div>

              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(q.id)}
                  className="text-slate-400 hover:text-rose-400 p-1 rounded hover:bg-rose-950/30 transition"
                  title="Remove question"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <textarea
              rows={2}
              value={q.text}
              onChange={(e) => handleTextChange(q.id, e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
        ))}
      </div>

      {/* Add Custom Question */}
      <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl mb-8 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Add Custom Research Question
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Dimension (e.g. security)"
            value={newDimension}
            onChange={(e) => setNewDimension(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
          />
          <input
            type="text"
            placeholder="Question text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            className="sm:col-span-2 px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>
        <button
          type="button"
          onClick={handleAddQuestion}
          disabled={!newText.trim()}
          className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium transition disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Append Question</span>
        </button>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800">
        <div className="text-xs text-slate-400">
          Total atomic questions: <span className="text-white font-mono">{questions.length}</span>
        </div>

        <button
          type="button"
          onClick={handleApprove}
          disabled={isLoading || questions.length === 0}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-900/30 transition disabled:opacity-50 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isLoading ? 'Approving Scope...' : 'Approve & Proceed to Research'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
