import { z } from 'zod';
import {
  CompetitorInput,
  DEFAULT_DIMENSIONS,
  ResearchRun,
  ResearchRunSetupInput,
} from '../types/index.js';

// URL validator that rejects unsafe protocols and dangerous destinations
export function isSafePublicUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    // Block localhost, link-local, loopback, private IP ranges
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0' ||
      hostname === '::' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('169.254.') || // link-local
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname) ||
      hostname.startsWith('fc') || // IPv6 unique local
      hostname.startsWith('fd') ||
      hostname.startsWith('fe80:') // IPv6 link-local
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export const CompetitorItemSchema = z.object({
  name: z.string().trim().min(1, 'Competitor name cannot be empty').max(80, 'Competitor name too long'),
  url: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || isSafePublicUrl(val), {
      message: 'Competitor URL must be a valid public HTTP/HTTPS URL (no localhost or private network)',
    }),
});

export const ResearchRunSetupSchema = z.object({
  category: z
    .string()
    .trim()
    .min(1, 'Category is required')
    .max(120, 'Category cannot exceed 120 characters'),
  objective: z
    .string()
    .trim()
    .min(1, 'Research objective is required')
    .max(500, 'Objective cannot exceed 500 characters'),
  competitors: z
    .array(CompetitorItemSchema)
    .min(2, 'At least 2 competitors are required for comparison')
    .max(3, 'Maximum of 3 competitors allowed for the MVP comparison')
    .refine(
      (items) => {
        const names = items.map((i) => i.name.toLowerCase().trim());
        return new Set(names).size === names.length;
      },
      { message: 'Competitor names must be unique' }
    ),
  dimensions: z.array(z.string().trim().min(1)).optional(),
  providerPreference: z.enum(['mock', 'live']).optional(),
  simulateFailure: z.boolean().optional(),
});

export class ResearchSetup {
  static validate(input: unknown): ResearchRunSetupInput {
    return ResearchRunSetupSchema.parse(input);
  }

  static createRun(input: ResearchRunSetupInput): ResearchRun {
    const validated = this.validate(input);
    const runId = `run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const competitors: CompetitorInput[] = validated.competitors.map((c, index) => ({
      id: `comp_${index + 1}_${c.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
      name: c.name.trim(),
      url: c.url?.trim() || undefined,
    }));

    const selectedDimensions =
      validated.dimensions && validated.dimensions.length > 0
        ? validated.dimensions
        : [...DEFAULT_DIMENSIONS];

    return {
      id: runId,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      category: validated.category.trim(),
      objective: validated.objective.trim(),
      competitors,
      selectedDimensions,
      provider: validated.providerPreference || 'live',
      questions: [],
      evidence: [],
      sourceFailures: [],
      observations: [],
      hypotheses: [],
      limitations: [
        'Observations are derived strictly from reviewed sources; missing information does not indicate feature absence.',
        'Opportunities are speculative hypotheses that require user validation experiments.',
      ],
      rawLogs: [`Run initialized in draft state with ${competitors.length} competitors.`],
    };
  }
}
