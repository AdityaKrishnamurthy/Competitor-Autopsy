import React from 'react';
import { X, ExternalLink, Calendar, Tag, Server, CheckCircle2 } from 'lucide-react';
import { EvidenceRecord } from '../types/index.js';

interface EvidenceModalProps {
  evidence: EvidenceRecord | null;
  onClose: () => void;
}

export const EvidenceModal: React.FC<EvidenceModalProps> = ({ evidence, onClose }) => {
  if (!evidence) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-slate-900 border border-slate-700/80 rounded-xl max-w-xl w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
            {evidence.id}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono capitalize">
            {evidence.sourceType.replace('_', ' ')}
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono uppercase">
            {evidence.provider}
          </span>
        </div>

        <h3 className="text-base font-semibold text-white mb-2 leading-snug">
          {evidence.sourceTitle}
        </h3>

        <div className="flex items-center gap-1 text-xs text-emerald-400 mb-4 hover:underline break-all">
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          <a href={evidence.sourceUrl} target="_blank" rel="noopener noreferrer">
            {evidence.sourceUrl}
          </a>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 rounded-lg p-4 mb-4">
          <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">
            Exact Unaltered Excerpt:
          </div>
          <p className="text-sm text-slate-200 leading-relaxed italic font-serif">
            "{evidence.excerpt}"
          </p>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            <span>Retrieved: {new Date(evidence.retrievedAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Traceable Citation</span>
          </div>
        </div>
      </div>
    </div>
  );
};
