import React, { useState } from 'react';
import { ResearchRun } from '../types/index.js';
import { FileText, Download, Copy, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { ReportExporter } from '../core/ReportExporter.js';

interface StepReportProps {
  run: ResearchRun;
}

export const StepReport: React.FC<StepReportProps> = ({ run }) => {
  const [copied, setCopied] = useState(false);
  const markdown = ReportExporter.exportToMarkdown(run);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `competitor-autopsy-${run.id}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium mb-2">
            <FileText className="w-3.5 h-3.5" />
            <span>Step 5 of 5: Markdown Report Export</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Competitor Intelligence Brief
          </h1>
          <p className="text-xs text-slate-400">
            A comprehensive, defensible brief ready for product team review, pitch decks, and leadership strategy memos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied to Clipboard' : 'Copy Markdown'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-900/30 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .md File</span>
          </button>
        </div>
      </div>

      {/* Metadata Overview Card */}
      <div className="mb-6 p-4 rounded-xl bg-slate-900/90 border border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <span className="text-slate-400 block mb-0.5">Category</span>
          <span className="text-white font-semibold truncate block">{run.category}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Competitors</span>
          <span className="text-white font-semibold block">{run.competitors.length} analyzed</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Evidence Records</span>
          <span className="text-emerald-400 font-mono font-semibold block">{run.evidence.length} cards</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Citation Check</span>
          <span
            className={`font-semibold font-mono block ${
              run.citationValidation?.isValid ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {run.citationValidation?.isValid ? '100% CLEAN' : 'ISSUES DETECTED'}
          </span>
        </div>
      </div>

      {/* Markdown Preview Area */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-6 overflow-x-auto shadow-2xl">
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800 text-xs text-slate-400 font-mono">
          <span>competitor-autopsy-{run.id}.md</span>
          <span>{markdown.split('\n').length} lines • {(markdown.length / 1024).toFixed(1)} KB</span>
        </div>

        <pre className="text-xs text-slate-300 font-mono whitespace-pre-wrap leading-relaxed select-text">
          {markdown}
        </pre>
      </div>
    </div>
  );
};
