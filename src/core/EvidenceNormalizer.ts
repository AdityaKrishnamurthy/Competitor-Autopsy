import { z } from 'zod';
import { EvidenceRecord, SourceType, ProviderType } from '../types/index.js';

const SourceTypeEnum = z.enum([
  'official_site',
  'pricing_page',
  'docs',
  'review',
  'other',
]);

const ProviderTypeEnum = z.enum(['mock', 'live']);

export const RawEvidenceInputSchema = z.object({
  id: z.string().optional(),
  competitorId: z.string().min(1, 'Competitor ID is required'),
  sourceTitle: z.string().trim().min(1).max(200),
  sourceUrl: z.string().trim().url('Invalid source URL'),
  excerpt: z.string().trim().min(1, 'Excerpt cannot be empty').max(1000, 'Excerpt too long'),
  sourceType: SourceTypeEnum.catch('other'),
  retrievedAt: z.string().datetime().catch(() => new Date().toISOString()),
  provider: ProviderTypeEnum.default('mock'),
  dimensions: z.array(z.string()).optional(),
});

export interface NormalizationResult {
  records: EvidenceRecord[];
  deduplicatedCount: number;
  idAliasMap: Record<string, string>; // Maps duplicate ID -> canonical ID
}

export class EvidenceNormalizer {
  /**
   * Normalizes a collection of evidence records, ensuring schema compliance,
   * safe deduplication (by URL + competitor + excerpt hash), and stable IDs.
   */
  static normalizeCollection(
    rawRecords: unknown[],
    validCompetitorIds: string[]
  ): NormalizationResult {
    const validCompIdSet = new Set(validCompetitorIds);
    const validatedRecords: EvidenceRecord[] = [];
    const seenContentKeys = new Map<string, string>(); // contentKey -> canonicalId
    const idAliasMap: Record<string, string> = {};
    let deduplicatedCount = 0;

    rawRecords.forEach((raw, index) => {
      const parsed = RawEvidenceInputSchema.safeParse(raw);
      if (!parsed.success) {
        // Skip malformed records rather than crashing, keep count
        return;
      }

      const data = parsed.data;

      // Reject evidence belonging to non-existent competitors
      if (!validCompIdSet.has(data.competitorId)) {
        return;
      }

      const canonicalId = data.id || `ev_norm_${index + 1}`;

      // Normalize URL for duplicate detection
      let normalizedUrl: string;
      try {
        const u = new URL(data.sourceUrl);
        normalizedUrl = `${u.protocol}//${u.hostname.toLowerCase()}${u.pathname.replace(/\/+$/, '')}${u.search}`;
      } catch {
        normalizedUrl = data.sourceUrl.trim().toLowerCase();
      }

      // Content signature key for deduplication
      const excerptClean = data.excerpt.replace(/\s+/g, ' ').trim().toLowerCase();
      const contentKey = `${data.competitorId}::${normalizedUrl}::${excerptClean}`;

      if (seenContentKeys.has(contentKey)) {
        // Duplicate detected! Map this ID to the canonical ID
        const existingCanonicalId = seenContentKeys.get(contentKey)!;
        idAliasMap[canonicalId] = existingCanonicalId;
        deduplicatedCount++;
        return;
      }

      // Register new unique record
      seenContentKeys.set(contentKey, canonicalId);
      idAliasMap[canonicalId] = canonicalId;

      validatedRecords.push({
        id: canonicalId,
        competitorId: data.competitorId,
        sourceTitle: data.sourceTitle,
        sourceUrl: data.sourceUrl,
        excerpt: data.excerpt.trim(),
        sourceType: data.sourceType as SourceType,
        retrievedAt: data.retrievedAt,
        provider: data.provider as ProviderType,
        ...(data.dimensions && data.dimensions.length > 0 ? { dimensions: data.dimensions } : {}),
      });
    });

    return {
      records: validatedRecords,
      deduplicatedCount,
      idAliasMap,
    };
  }

  /**
   * Filter evidence by competitor, source type, or query.
   */
  static filterEvidence(
    records: EvidenceRecord[],
    criteria: {
      competitorId?: string;
      sourceType?: SourceType;
      searchQuery?: string;
    }
  ): EvidenceRecord[] {
    return records.filter((r) => {
      if (criteria.competitorId && r.competitorId !== criteria.competitorId) {
        return false;
      }
      if (criteria.sourceType && r.sourceType !== criteria.sourceType) {
        return false;
      }
      if (criteria.searchQuery) {
        const q = criteria.searchQuery.toLowerCase();
        const matchesTitle = r.sourceTitle.toLowerCase().includes(q);
        const matchesExcerpt = r.excerpt.toLowerCase().includes(q);
        const matchesUrl = r.sourceUrl.toLowerCase().includes(q);
        if (!matchesTitle && !matchesExcerpt && !matchesUrl) {
          return false;
        }
      }
      return true;
    });
  }
}
