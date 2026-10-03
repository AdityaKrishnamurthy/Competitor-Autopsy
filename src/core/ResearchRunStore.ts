import { ResearchRun } from '../types/index.js';

export class ResearchRunStore {
  private runs: Map<string, ResearchRun> = new Map();
  private static instance: ResearchRunStore;

  private constructor() {}

  static getInstance(): ResearchRunStore {
    if (!ResearchRunStore.instance) {
      ResearchRunStore.instance = new ResearchRunStore();
    }
    return ResearchRunStore.instance;
  }

  save(run: ResearchRun): ResearchRun {
    const updated = {
      ...run,
      updatedAt: new Date().toISOString(),
    };
    this.runs.set(run.id, updated);
    return updated;
  }

  get(id: string): ResearchRun | undefined {
    return this.runs.get(id);
  }

  delete(id: string): boolean {
    return this.runs.delete(id);
  }

  list(): ResearchRun[] {
    return Array.from(this.runs.values());
  }

  clear(): void {
    this.runs.clear();
  }
}
