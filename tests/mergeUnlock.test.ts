import { describe, expect, it } from 'vitest';
import { initialState, type GameState, type Role } from '../src/core/state';
import { canMerge, isMergeUnlocked, mergeTargetLevel } from '../src/core/merge';
import { hireWorker } from '../src/core/workers';
import { tick } from '../src/core/sim';
import { deserialize, serialize } from '../src/core/save';

function add(state: GameState, role: Role, count = 1, level = 0): void {
  for (let i = 0; i < count; i++) {
    const worker = hireWorker(state, role, { free: true, spawnDir: { x: 0, y: 0, z: 1 } })!;
    worker.level = level;
  }
}

function buildState(): GameState {
  const state = initialState();
  add(state, 'planter', 47);
  add(state, 'lumberjack', 40);
  add(state, 'carrier', 18);
  for (let i = 0; i < 10; i++) tick(state, 0.1);
  return state;
}

describe('merge unlocks with old-save state', () => {
  it('unlocks planter level 0 from owned counts while lumberjack and carrier stay locked', () => {
    const state = buildState();
    expect(isMergeUnlocked(state, 'planter')).toBe(true);
    expect(canMerge(state, 'planter')).toBe(true);
    expect(isMergeUnlocked(state, 'lumberjack')).toBe(false);
    expect(isMergeUnlocked(state, 'carrier')).toBe(false);
  });

  it('keeps level-0 planter unlock across serialize and deserialize', () => {
    const state = buildState();
    const reloaded = deserialize(serialize(state))!;
    expect(isMergeUnlocked(reloaded, 'planter')).toBe(true);
    expect(canMerge(reloaded, 'planter')).toBe(true);
    expect(isMergeUnlocked(reloaded, 'lumberjack')).toBe(false);
    expect(isMergeUnlocked(reloaded, 'carrier')).toBe(false);
  });
});

describe('mergeTargetLevel', () => {
  it('targets level 1 (index 0) when it is mergeable, even with 45+ workers', () => {
    const state = initialState();
    add(state, 'planter', 47);
    add(state, 'lumberjack', 58);
    expect(mergeTargetLevel(state, 'planter')).toBe(0);
    expect(mergeTargetLevel(state, 'lumberjack')).toBe(0);
    expect(canMerge(state, 'lumberjack', mergeTargetLevel(state, 'lumberjack'))).toBe(true);
  });

  it('reports the first locked level when nothing is mergeable', () => {
    const state = initialState();
    add(state, 'carrier', 2);
    expect(mergeTargetLevel(state, 'carrier')).toBe(0);
    expect(canMerge(state, 'carrier', 0)).toBe(false);
  });

  it('moves up to a higher level that can be merged', () => {
    const state = initialState();
    add(state, 'planter', 1);
    add(state, 'planter', 45, 1);
    expect(mergeTargetLevel(state, 'planter')).toBe(1);
  });
});
