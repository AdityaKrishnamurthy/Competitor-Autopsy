export type SourceType =
  | 'official_site'
  | 'pricing_page'
  | 'docs'
  | 'review'
  | 'other';

export type ProviderType = 'mock' | 'live';

export type ObservationStatus = 'supported' | 'partial' | 'not_found';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type RunStatus =
  | 'draft'
  | 'questions_ready'
  | 'researching'
  | 'evidence_ready'
  | 'partial_results'
  | 'report_ready'
  | 'failed';

export interface CompetitorInput {
  id: string;
  name: string;
  url?: string;
}

export interface ResearchQuestion {
  id: string;
  text: string;
  dimension: string;
  competitorIds: string[];
}

export interface EvidenceRecord {
  id: string;
  competitorId: string;
  sourceTitle: string;
  sourceUrl: string;
  excerpt: string;
  sourceType: SourceType;
  retrievedAt: string;
  provider: ProviderType;
  /** Research dimensions this excerpt was extracted for (live provider). */
  dimensions?: string[];
}

export interface Observation {
  id: string;
  competitorId: string;
  dimension: string;
  statement: string;
  evidenceIds: string[];
  status: ObservationStatus;
}

export interface OpportunityHypothesis {
  id: string;
  title: string;
  rationale: string;
  supportingEvidenceIds: string[];
  assumptions: string[];
  confidence: ConfidenceLevel;
  validationExperiment: string;
}

export interface SourceFailure {
  competitorId: string;
  sourceUrl: string;
  reason: string;
  timestamp: string;
}

export interface CitationValidationIssue {
  type: 'missing_id' | 'unsupported_factual_claim' | 'empty_evidence' | 'invalid_id';
  targetType: 'observation' | 'hypothesis';
  targetId: string;
  targetDescription: string;
  invalidEvidenceId?: string;
  message: string;
}

export interface CitationValidationResult {
  isValid: boolean;
  issues: CitationValidationIssue[];
  totalEvidenceCount: number;
  totalClaimsCount: number;
  verifiedClaimsCount: number;
}

export interface ResearchRunSetupInput {
  category: string;
  objective: string;
  competitors: Array<{
    name: string;
    url?: string;
  }>;
  dimensions?: string[];
  providerPreference?: ProviderType;
  simulateFailure?: boolean;
}

export interface SourceQuality {
  pagesFetched: number;
  fetchFailures: number;
  quotesProposed: number;
  quotesRejected: number;
}

export interface EvidenceQuality extends SourceQuality {
  matrix: Record<ObservationStatus, number>;
  citedCells: number;
  citationsValid: boolean;
  llmCalls: number;
  durationMs: number;
}

export interface ResearchRun {
  id: string;
  status: RunStatus;
  createdAt: string;
  updatedAt: string;
  category: string;
  objective: string;
  competitors: CompetitorInput[];
  selectedDimensions: string[];
  provider: ProviderType;
  questions: ResearchQuestion[];
  evidence: EvidenceRecord[];
  sourceFailures: SourceFailure[];
  observations: Observation[];
  hypotheses: OpportunityHypothesis[];
  citationValidation?: CitationValidationResult;
  evidenceQuality?: EvidenceQuality;
  limitations: string[];
  summary?: string;
  /** Whether the matrix and hypotheses were synthesized by the AI analyst. */
  aiAnalysis?: boolean;
  rawLogs?: string[];
}

export const DEFAULT_DIMENSIONS: readonly string[] = [
  'audience',
  'positioning',
  'features',
  'pricing signals',
  'onboarding',
  'integrations',
  'differentiators',
] as const;
