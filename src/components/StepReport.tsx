import React, { useState } from 'react';
import { ResearchRun } from '../types/index.js';
import { Download, Copy, Check, FileText } from 'lucide-react';
import { evidenceQualityRows, ReportExporter } from '../core/ReportExporter.js';
import { Button, SectionHeader } from './ui.js';

interface StepReportProps {
  run: ResearchRun;
}

export const StepReport: React.FC<StepReportProps> = ({ run }) => {
  const [copied, setCopied] = useState(false);
  const markdown = ReportExporter.exportToMarkdown(run);
  const fileName = `competitor-autopsy-${run.category.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.md`;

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
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const facts = [
    { label: 'Category', value: run.category },
    { label: 'Competitors', value: run.competitors.map((c) => c.name).join(', ') },
    { label: 'Excerpts', value: `${run.evidence.length} cited` },
    {
      label: 'Citations',
      value: run.citationValidation?.isValid ? 'All valid' : 'Issues found',
      tone: run.citationValidation?.isValid ? 'text-ok' : 'text-bad',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <SectionHeader
        index="06"
        label="Report"
        title={
          <>
            The <span className="italic">brief</span>
          </>
        }
        description="A Markdown report with the matrix, every hypothesis, and the full evidence appendix. Paste it into Notion, a doc or a PR."
        actions={
          <>
            <Button variant="secondary" onClick={handleCopy}>
              {copied ? <Check className="h-4 w-4 text-ok" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button variant="primary" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              Download .md
            </Button>
          </>
        }
      />

      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-4">
        {facts.map((f) => (
          <div key={f.label} className="bg-surface p-4">
            <dt className="eyebrow">{f.label}</dt>
            <dd className={`mt-1 truncate text-sm font-medium ${f.tone || 'text-ink'}`} title={f.value}>
              {f.value}
            </dd>
          </div>
        ))}
      </dl>

      {run.evidenceQuality && (
        <section className="mb-6 rounded-2xl border border-line bg-surface p-5" aria-labelledby="quality-heading">
          <h2 id="quality-heading" className="mb-3 text-base font-semibold text-ink">Evidence quality</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {evidenceQualityRows(run.evidenceQuality).map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                <dt className="text-sm text-sub">{label}</dt>
                <dd className="text-sm font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-raised shadow-lift">
        <div className="flex items-center gap-2 border-b border-line bg-surface px-5 py-3 font-mono text-xs text-sub">
          <FileText className="h-3.5 w-3.5" />
          <span className="truncate">{fileName}</span>
          <span className="ml-auto shrink-0 text-faint">{markdown.split('\n').length} lines</span>
        </div>
        <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap p-6 font-mono text-[12.5px] leading-relaxed text-sub sm:p-8">
          {markdown}
        </pre>
      </div>
    </div>
  );
};
