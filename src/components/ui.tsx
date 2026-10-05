import React from 'react';
import { ObservationStatus } from '../types/index.js';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-bg hover:bg-ink/90 shadow-soft disabled:bg-ink/40',
  secondary:
    'bg-raised text-ink border border-line hover:border-edge hover:bg-surface shadow-soft',
  ghost: 'text-sub hover:text-ink hover:bg-ink/5',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' | 'lg' }
> = ({ variant = 'secondary', size = 'md', className = '', children, ...props }) => {
  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-9 px-3.5 text-[13px] gap-2',
    lg: 'h-11 px-5 text-sm gap-2',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${sizes[size]} ${BUTTON_STYLES[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

/** Page heading: mono section number + serif title + supporting copy. */
export const SectionHeader: React.FC<{
  index: string;
  label: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ index, label, title, description, actions }) => (
  <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between animate-fade-up">
    <div className="max-w-2xl">
      <div className="eyebrow mb-3 flex items-center gap-2">
        <span className="text-accent">{index}</span>
        <span className="h-px w-6 bg-edge" />
        <span>{label}</span>
      </div>
      <h1 className="font-serif text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl">{title}</h1>
      {description && <p className="mt-3 text-[15px] leading-relaxed text-sub">{description}</p>}
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div {...props} className={`rounded-2xl border border-line bg-surface shadow-soft ${className}`}>
    {children}
  </div>
);

export const Tag: React.FC<{ children: React.ReactNode; tone?: 'neutral' | 'accent' | 'ok' | 'warn' | 'bad'; className?: string }> = ({
  children,
  tone = 'neutral',
  className = '',
}) => {
  const tones = {
    neutral: 'border-line text-sub bg-bg/60',
    accent: 'border-accent/30 text-accent bg-accent/10',
    ok: 'border-ok/30 text-ok bg-ok/10',
    warn: 'border-warn/30 text-warn bg-warn/10',
    bad: 'border-bad/30 text-bad bg-bad/10',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10.5px] uppercase tracking-wider ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

const STATUS_META: Record<ObservationStatus, { label: string; dot: string; text: string }> = {
  supported: { label: 'Supported', dot: 'bg-ok', text: 'text-ok' },
  partial: { label: 'Partial', dot: 'bg-warn', text: 'text-warn' },
  not_found: { label: 'Not found', dot: 'bg-faint', text: 'text-faint' },
};

export const StatusDot: React.FC<{ status: ObservationStatus }> = ({ status }) => {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider ${meta.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
};

/** Compact citation marker, e.g. [ev_live_3] → "3". */
export const CitationChip: React.FC<{ id: string; onClick: () => void }> = ({ id, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title={`Open evidence ${id}`}
    className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-bg/70 px-1.5 font-mono text-[10.5px] text-sub transition hover:border-accent hover:bg-accent/10 hover:text-accent cursor-pointer"
  >
    {shortId(id)}
  </button>
);

export function shortId(id: string): string {
  const match = id.match(/(\d+)$/);
  return match ? match[1] : id;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Initials monogram used as a competitor avatar. */
export const Monogram: React.FC<{ name: string; index: number; size?: 'sm' | 'md' }> = ({ name, index, size = 'md' }) => {
  const hues = ['bg-accent/15 text-accent', 'bg-ok/15 text-ok', 'bg-warn/15 text-warn'];
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-semibold ${hues[index % hues.length]} ${
        size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs'
      }`}
    >
      {initials}
    </span>
  );
};

export const SOURCE_TYPE_LABEL: Record<string, string> = {
  official_site: 'Official site',
  pricing_page: 'Pricing',
  docs: 'Docs',
  review: 'Review',
  other: 'Other',
};
