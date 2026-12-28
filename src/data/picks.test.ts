import { describe, expect, it } from 'vitest';
import { BY_ID, GOALS, PICKS, picksForGoal, type Goal } from './picks';

describe('picks', () => {
  it('has unique ids', () => {
    expect(new Set(PICKS.map((p) => p.id)).size).toBe(PICKS.length);
  });

  it('has one pick per category', () => {
    expect(new Set(PICKS.map((p) => p.category)).size).toBe(PICKS.length);
  });

  it('gives every pick at least one citation and a way to be wrong', () => {
    for (const pick of PICKS) {
      expect(pick.evidence.length, pick.id).toBeGreaterThan(0);
      expect(pick.changeMyMind.length, pick.id).toBeGreaterThan(20);
      for (const source of pick.evidence) {
        expect(source.url, pick.id).toMatch(/^https:\/\//);
      }
    }
  });
});

describe('goals', () => {
  const goals = Object.keys(GOALS) as Goal[];

  // A ranking that silently drops a pick would hide it from the whole app.
  it('ranks every pick exactly once, for every goal', () => {
    for (const goal of goals) {
      const { order } = GOALS[goal];
      expect(order.length, goal).toBe(PICKS.length);
      expect(new Set(order).size, goal).toBe(PICKS.length);
      for (const id of order) expect(BY_ID.has(id), `${goal}: ${id}`).toBe(true);
    }
  });

  it('returns every pick, reordered', () => {
    for (const goal of goals) {
      const ordered = picksForGoal(goal);
      expect(ordered.length).toBe(PICKS.length);
      expect(new Set(ordered.map((p) => p.id))).toEqual(new Set(PICKS.map((p) => p.id)));
    }
  });

  it('falls back to site order without a goal', () => {
    expect(picksForGoal(null)).toEqual(PICKS);
  });
});
