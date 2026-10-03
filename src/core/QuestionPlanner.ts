import { z } from 'zod';
import { ResearchQuestion, ResearchRun } from '../types/index.js';

const DIMENSION_QUESTION_TEMPLATES: Record<string, string> = {
  audience: 'What specific customer segment and team size is the primary target audience?',
  positioning: 'How does the product position its core value proposition against alternatives?',
  features: 'What core features and technical capabilities are documented in public sources?',
  'pricing signals': 'What pricing structure, trial model, or entry tier is publicly disclosed?',
  onboarding: 'What is the onboarding experience, self-serve availability, and time-to-value?',
  integrations: 'What key integrations, developer APIs, or ecosystem connectors are supported?',
  differentiators: 'What unique selling points or standout mechanisms are claimed?',
};

export const ResearchQuestionSchema = z.object({
  id: z.string().min(1, 'Question ID is required'),
  text: z.string().trim().min(5, 'Question text must be at least 5 characters'),
  dimension: z.string().trim().min(1, 'Dimension is required'),
  competitorIds: z
    .array(z.string().min(1))
    .min(1, 'Question must apply to at least one competitor'),
});

export class QuestionPlanner {
  /**
   * Generates atomic, deterministic questions across all selected dimensions and competitors.
   */
  static generateDefaultQuestions(run: ResearchRun): ResearchQuestion[] {
    const competitorIds = run.competitors.map((c) => c.id);
    const questions: ResearchQuestion[] = [];

    run.selectedDimensions.forEach((dimension, index) => {
      const template =
        DIMENSION_QUESTION_TEMPLATES[dimension] ||
        `What evidence is publicly available regarding ${dimension}?`;

      questions.push({
        id: `q_${index + 1}_${dimension.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
        text: template,
        dimension,
        competitorIds: [...competitorIds],
      });
    });

    return questions;
  }

  /**
   * Validates a list of questions against the run's competitors.
   */
  static validateQuestions(
    questions: unknown,
    validCompetitorIds: string[]
  ): ResearchQuestion[] {
    const schema = z.array(ResearchQuestionSchema).min(1, 'At least one question is required');
    const parsed = schema.parse(questions);

    const validIdSet = new Set(validCompetitorIds);
    const questionIdSet = new Set<string>();

    for (const q of parsed) {
      if (questionIdSet.has(q.id)) {
        throw new Error(`Duplicate question ID detected: ${q.id}`);
      }
      questionIdSet.add(q.id);

      for (const compId of q.competitorIds) {
        if (!validIdSet.has(compId)) {
          throw new Error(
            `Question "${q.text}" references unknown competitor ID: "${compId}". Valid IDs: ${validCompetitorIds.join(', ')}`
          );
        }
      }
    }

    return parsed;
  }

  /**
   * Updates and approves the research questions for a run, transitioning it to `questions_ready`.
   */
  static approveQuestions(run: ResearchRun, questions: ResearchQuestion[]): ResearchRun {
    const validCompetitorIds = run.competitors.map((c) => c.id);
    const validated = this.validateQuestions(questions, validCompetitorIds);

    return {
      ...run,
      questions: validated,
      status: 'questions_ready',
      updatedAt: new Date().toISOString(),
      rawLogs: [
        ...(run.rawLogs || []),
        `Approved ${validated.length} research questions. State transitioned to questions_ready.`,
      ],
    };
  }
}
