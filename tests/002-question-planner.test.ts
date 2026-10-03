import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { ResearchSetup } from '../src/core/ResearchSetup.js';
import { QuestionPlanner } from '../src/core/QuestionPlanner.js';
import { ResearchRunStore } from '../src/core/ResearchRunStore.js';
import { createApp } from '../server/app.js';
import { ResearchQuestion } from '../src/types/index.js';

describe('Plan 002: Research Question Planner', () => {
  const store = ResearchRunStore.getInstance();

  beforeEach(() => {
    store.clear();
  });

  const createSampleRun = () => {
    return ResearchSetup.createRun({
      category: 'Code Review Automation',
      objective: 'Compare pricing, onboarding, and CI integrations',
      competitors: [
        { name: 'GitPatrol', url: 'https://gitpatrol.example.com' },
        { name: 'ReviewNexus', url: 'https://reviewnexus.example.com' },
      ],
      dimensions: ['pricing signals', 'onboarding', 'integrations'],
    });
  };

  it('generates comparable default questions for each selected dimension', () => {
    const run = createSampleRun();
    const questions = QuestionPlanner.generateDefaultQuestions(run);

    expect(questions).toHaveLength(3);
    const dimensions = questions.map((q) => q.dimension);
    expect(dimensions).toEqual(['pricing signals', 'onboarding', 'integrations']);

    // Ensure all competitors are covered
    for (const q of questions) {
      expect(q.competitorIds).toEqual(run.competitors.map((c) => c.id));
      expect(q.text.length).toBeGreaterThan(10);
    }
  });

  it('rejects questions referencing unknown competitor IDs', () => {
    const run = createSampleRun();
    const badQuestions: ResearchQuestion[] = [
      {
        id: 'q_bad',
        dimension: 'pricing signals',
        text: 'What is the pricing?',
        competitorIds: ['comp_unknown_999'],
      },
    ];

    expect(() =>
      QuestionPlanner.validateQuestions(
        badQuestions,
        run.competitors.map((c) => c.id)
      )
    ).toThrow(/unknown competitor ID/);
  });

  it('rejects duplicate question IDs', () => {
    const run = createSampleRun();
    const compIds = run.competitors.map((c) => c.id);
    const duplicateQuestions: ResearchQuestion[] = [
      { id: 'q_dup', dimension: 'features', text: 'Question 1', competitorIds: compIds },
      { id: 'q_dup', dimension: 'audience', text: 'Question 2', competitorIds: compIds },
    ];

    expect(() => QuestionPlanner.validateQuestions(duplicateQuestions, compIds)).toThrow(
      /Duplicate question ID/
    );
  });

  it('approves questions, sets state to questions_ready, and preserves empty evidence', () => {
    const run = createSampleRun();
    const questions = QuestionPlanner.generateDefaultQuestions(run);
    const approved = QuestionPlanner.approveQuestions(run, questions);

    expect(approved.status).toBe('questions_ready');
    expect(approved.questions).toHaveLength(3);
    // UI does not imply research has occurred yet
    expect(approved.evidence).toHaveLength(0);
    expect(approved.observations).toHaveLength(0);
  });

  it('interacts with API to fetch defaults and approve questions', async () => {
    const app = createApp();

    // 1. Create run
    const createRes = await request(app)
      .post('/api/research-runs')
      .send({
        category: 'Project Management',
        objective: 'Compare task triage features',
        competitors: [{ name: 'TaskForge' }, { name: 'FlowSprint' }],
      });
    const runId = createRes.body.id;

    // 2. Fetch default proposed questions
    const defaultsRes = await request(app).get(`/api/research-runs/${runId}/questions/defaults`);
    expect(defaultsRes.status).toBe(200);
    expect(defaultsRes.body.questions.length).toBeGreaterThan(0);

    // 3. User edits questions and approves
    const editedQuestions: ResearchQuestion[] = [
      ...defaultsRes.body.questions,
      {
        id: 'q_custom_speed',
        dimension: 'performance',
        text: 'What are the reported latency benchmarks?',
        competitorIds: createRes.body.competitors.map((c: { id: string }) => c.id),
      },
    ];

    const approveRes = await request(app)
      .post(`/api/research-runs/${runId}/questions`)
      .send({ questions: editedQuestions });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.status).toBe('questions_ready');
    expect(approveRes.body.questions).toHaveLength(editedQuestions.length);
  });
});
