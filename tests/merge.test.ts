import { afterEach, describe, expect, it, vi } from 'vitest';
import { initialState, type GameState, type Plot, type Role, type Vec3, type Worker } from '../src/core/state';
import { MERGE_COUNT, MERGED_LEVEL, incomeWeight } from '../src/core/config/levels';
import { PLANET_RADIUS } from '../src/core/config/world';
import { canMerge, countWorkers, isMergeUnlocked, mergeWorkers } from '../src/core/merge';
import { hireWorker } from '../src/core/workers';
import { buyBlessing } from '../src/core/blessings';
import { incomePerSecond } from '../src/core/economy';
import { collectPileByPlayer } from '../src/core/wood';
import { spawnLogPiles } from '../src/core/game';
import { tick } from '../src/core/sim';
import { deserialize, deserializeProgression, deserializeWorld, serialize } from '../src/core/save';
import { captureProgression, type ProgressionSnapshot } from '../src/core/progression';
import { captureWorld } from '../src/core/worldSnapshot';
import { LocalStorageProgressionRepository } from '../src/persistence/localCache';
import { LayeredProgressionStore, REMOTE_DEBOUNCE_MS } from '../src/persistence/layeredStore';
import { Progression } from '../src/app/progression';

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

function add(state: GameState, role: Role, count = 1, level = 0): Worker[] {
  return Array.from({ length: count }, () => {
    const worker = hireWorker(state, role, { free: true, spawnDir: { x: 0, y: 0, z: 1 } })!;
    worker.level = level;
    return worker;
  });
}

function addPlot(state: GameState, extra: Partial<Plot> = {}, dir: Vec3 = { x: 1, y: 0, z: 0 }): Plot {
  const plots = state.planets.verdant.plots;
  const plot: Plot = { id: plots.length, dir, state: 'empty', timer: 0, woodLeft: 0, ...extra };
  plots.push(plot);
  return plot;
}

function runUntil(state: GameState, done: () => boolean, seconds = 200): number {
  for (let step = 1; step <= seconds * 10; step++) {
    tick(state, 0.1);
    if (done()) return step;
  }
  throw new Error('condition never met');
}

const credits = (state: GameState): number => state.currencies.credits.toNumber();

describe('merging workers', () => {
  it('needs 3 level 1 workers, removes exactly those, and charges nothing', () => {
    const state = initialState();
    state.mergeUnlocks['planter:0'] = true;
    add(state, 'planter', MERGE_COUNT - 1);
    expect(canMerge(state, 'planter')).toBe(false);
    expect(mergeWorkers(state, 'planter')).toBeUndefined();
    expect(state.planets.verdant.workers).toHaveLength(MERGE_COUNT - 1);

    add(state, 'planter', 3);
    state.upgrades.planter = 9;
    const roster = state.planets.verdant.workers;
    const merged = mergeWorkers(state, 'planter')!;
    expect(merged.level).toBe(MERGED_LEVEL);
    expect(state.planets.verdant.workers).toBe(roster);
    expect(countWorkers(state, 'planter', 0)).toBe(2);
    expect(countWorkers(state, 'planter', MERGED_LEVEL)).toBe(1);
    expect(credits(state)).toBe(100);
    expect(state.upgrades.planter).toBe(9);
    expect(new Set(roster.map((w) => w.id)).size).toBe(roster.length);
  });

  it('does not count level 2 workers towards another merge and still allows buying level 1', () => {
    const state = initialState();
    state.mergeUnlocks['planter:0'] = true;
    add(state, 'planter', 2);
    add(state, 'planter', 1, MERGED_LEVEL);
    expect(canMerge(state, 'planter')).toBe(false);
    const bought = hireWorker(state, 'planter')!;
    expect(bought.level).toBe(0);
    expect(canMerge(state, 'planter')).toBe(true);
  });

  it('locks lumberjacks and carriers until a level 2 planter exists', () => {
    const state = initialState();
    add(state, 'lumberjack', 3);
    add(state, 'carrier', 3);
    add(state, 'planter', 3);
    expect(isMergeUnlocked(state, 'lumberjack')).toBe(false);
    expect(mergeWorkers(state, 'lumberjack')).toBeUndefined();
    expect(mergeWorkers(state, 'carrier')).toBeUndefined();
    state.mergeUnlocks['planter:0'] = true;
    mergeWorkers(state, 'planter');
    state.mergeUnlocks['lumberjack:0'] = true;
    state.mergeUnlocks['carrier:0'] = true;
    expect(mergeWorkers(state, 'lumberjack')?.role).toBe('lumberjack');
    expect(mergeWorkers(state, 'carrier')?.role).toBe('carrier');
    expect(state.planets.verdant.workers).toHaveLength(3);
  });

  it('takes resting workers first, frees reserved plots and sells carried logs', () => {
    const state = initialState();
    state.mergeUnlocks['carrier:0'] = true;
    add(state, 'planter', 1, MERGED_LEVEL);
    const busy = add(state, 'carrier', 5);
    const resting = add(state, 'carrier', 0);
    const reserved = busy.map((w) => {
      w.state = 'carrying';
      w.carryingLogs = 3;
      return addPlot(state, { reservedBy: w.id });
    });
    const merged = mergeWorkers(state, 'carrier')!;
    const left = state.planets.verdant.workers.filter((w) => w.role === 'carrier' && w.id !== merged.id);
    // 12 resting plus the first 3 busy workers are consumed.
    expect(left.map((w) => w.id)).toEqual([busy[3].id, busy[4].id]);
    expect(left.some((w) => resting.includes(w))).toBe(false);
    expect(reserved.map((p) => p.reservedBy)).toEqual([undefined, undefined, undefined, busy[3].id, busy[4].id]);
    expect(credits(state)).toBe(100 + 9 * 2);
  });

  it('keeps blessing workers at level 1', () => {
    const state = initialState();
    state.wood = state.wood.add(100000);
    buyBlessing(state, 'planters');
    expect(countWorkers(state, 'planter', 0)).toBe(25);
  });

  it('counts a level 2 worker as 3.2 level 1 workers in income', () => {
    const one = initialState();
    add(one, 'planter', 1, MERGED_LEVEL);
    const base = initialState();
    add(base, 'planter', 1);
    expect(incomeWeight(MERGED_LEVEL)).toBeCloseTo(3.2);
    expect(incomePerSecond(one).toNumber()).toBeCloseTo(incomePerSecond(base).toNumber() * 3.2);
  });
});

describe('level 2 trees', () => {
  it('are planted by level 2 planters and fall into 3 logs', () => {
    const state = initialState();
    add(state, 'planter', 1, MERGED_LEVEL);
    const plot = addPlot(state);
    runUntil(state, () => plot.state === 'sapling');
    expect(plot.level).toBe(MERGED_LEVEL);
    state.planets.verdant.workers.length = 0;
    runUntil(state, () => plot.state === 'grown');
    plot.state = 'falling';
    plot.timer = 0.1;
    tick(state, 0.1);
    expect(plot.state).toBe('logs');
    expect(plot.woodLeft).toBe(3);
  });

  it('are carried in one 4.5 second pickup and sold at 6 credits a log', () => {
    const state = initialState();
    const [carrier] = add(state, 'carrier', 1, MERGED_LEVEL);
    const plot = addPlot(state, { state: 'logs', level: MERGED_LEVEL, woodLeft: 3 });
    runUntil(state, () => carrier.state === 'picking');
    const ticks = runUntil(state, () => carrier.state === 'carrying');
    expect(ticks).toBeGreaterThanOrEqual(15);
    expect(ticks).toBeLessThanOrEqual(16);
    expect(carrier.carryingLogs).toBe(3);
    expect(plot.state).toBe('empty');
    expect(plot.level).toBeUndefined();
    runUntil(state, () => credits(state) > 100);
    expect(credits(state)).toBeCloseTo(100 + 3 * 2 * 3.2);
  });

  it('pay the level 2 price when the player taps them', () => {
    const state = initialState();
    const plot = addPlot(state, { state: 'logs', level: MERGED_LEVEL, woodLeft: 9 });
    expect(collectPileByPlayer(state, plot.id)).toBe(9);
    runUntil(state, () => plot.state === 'empty');
    expect(credits(state)).toBeCloseTo(100 + 9 * 6.4);
    expect(plot.level).toBeUndefined();
  });

  it('become level 1 piles when the dev action reuses the plot', () => {
    const state = initialState();
    const plot = addPlot(state, { state: 'grown', level: MERGED_LEVEL });
    spawnLogPiles(state, 1, () => 0);
    expect(plot).toMatchObject({ state: 'logs', woodLeft: 3 });
    expect(plot.level).toBeUndefined();
  });
});

describe('level separation', () => {
  for (const role of ['lumberjack', 'carrier'] as const) {
    for (const level of [0, MERGED_LEVEL]) {
      it(`${role} level ${level + 1} ignores the other level`, () => {
        const state = initialState();
        const [worker] = add(state, role, 1, level);
        const other = level === 0 ? MERGED_LEVEL : undefined;
        const stage = role === 'carrier' ? 'logs' : 'grown';
        const foreign = addPlot(state, { state: stage, level: other, woodLeft: stage === 'logs' ? 3 : 0 });
        for (let i = 0; i < 100; i++) tick(state, 0.1);
        expect(foreign.reservedBy).toBeUndefined();
        expect(foreign.state).toBe(stage);
        expect(worker.state).toBe('waiting');
      });
    }
  }

  it('lets a lumberjack self-haul when only a carrier of the other level exists', () => {
    for (const level of [0, MERGED_LEVEL]) {
      const state = initialState();
      const [lumberjack] = add(state, 'lumberjack', 1, level);
      add(state, 'carrier', 1, level === 0 ? MERGED_LEVEL : 0);
      const plot = addPlot(state, { state: 'logs', level: level || undefined, woodLeft: level ? 9 : 3 });
      runUntil(state, () => credits(state) > 100);
      expect(plot.woodLeft).toBe(level ? 8 : 2);
      expect(lumberjack.carryingLogs).toBe(0);
      expect(credits(state)).toBeCloseTo(100 + (level ? 6.4 : 2));
    }
  });

  it('leaves piles to a carrier of the same level', () => {
    const state = initialState();
    add(state, 'lumberjack', 1, MERGED_LEVEL);
    const [carrier] = add(state, 'carrier', 1, MERGED_LEVEL);
    const plot = addPlot(state, { state: 'logs', level: MERGED_LEVEL, woodLeft: 9 });
    runUntil(state, () => plot.reservedBy !== undefined);
    expect(plot.reservedBy).toBe(carrier.id);
  });
});

describe('level 2 persistence', () => {
  it('keeps level 2 workers, trees and partly collected piles across a reload', () => {
    const state = initialState();
    add(state, 'planter', 1, MERGED_LEVEL);
    addPlot(state, { state: 'logs', level: MERGED_LEVEL, woodLeft: 3 });
    addPlot(state, { state: 'grown', level: MERGED_LEVEL });
    const world = deserializeWorld(serialize(captureWorld(state)))!;
    const progress = deserializeProgression(serialize(captureProgression(state, 1, 1)))!;
    expect(world.planets.verdant.plots[0]).toMatchObject({ level: MERGED_LEVEL, woodLeft: 3 });
    expect(world.planets.verdant.plots[1].level).toBe(MERGED_LEVEL);
    expect(progress.planets.verdant.workers[0].level).toBe(MERGED_LEVEL);
  });

  it('loads older saves as level 1 and still caps their piles at 3 logs', () => {
    const state = initialState();
    add(state, 'planter');
    addPlot(state, { state: 'logs', woodLeft: 9 });
    const raw = JSON.parse(serialize(state));
    delete raw.planets.verdant.workers[0].level;
    const loaded = deserialize(JSON.stringify(raw))!;
    expect(loaded.planets.verdant.workers[0].level).toBe(0);
    expect(loaded.planets.verdant.plots[0].woodLeft).toBe(3);
    expect(loaded.planets.verdant.plots[0].level).toBeUndefined();
  });

  it('saves a merge to the local cache and world at once and queues it for remote sync', async () => {
    vi.useFakeTimers();
    const entries = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => entries.get(key) ?? null,
      setItem: (key: string, value: string) => { entries.set(key, value); },
      removeItem: (key: string) => { entries.delete(key); },
    });
    const state = initialState();
    state.mergeUnlocks['planter:0'] = true;
    add(state, 'planter', 15);
    const cache = new LocalStorageProgressionRepository();
    const sent: ProgressionSnapshot[] = [];
    const store = new LayeredProgressionStore(state, 'anon:test', cache, {
      load: async () => null,
      save: async (_id, snapshot) => { sent.push(snapshot); },
    }, { now: () => 20 }, () => {}, null);
    const merged = new Progression(state, store).merge('planter', { x: 0, y: 0, z: 1 })!;

    const saved = cache.loadSync('anon:test')!;
    expect(saved.planets.verdant.workers.some((w) => w.id === merged.id && w.level === MERGED_LEVEL)).toBe(true);
    const reloaded = cache.loadGame('anon:test', 30).state.planets.verdant.workers;
    expect(reloaded.some((w) => w.id === merged.id && w.level === MERGED_LEVEL)).toBe(true);
    const mergedReloaded = reloaded.find((w) => w.id === merged.id)!;
    expect(mergedReloaded.pos).toEqual({ x: 0, y: 0, z: PLANET_RADIUS });
    await vi.advanceTimersByTimeAsync(REMOTE_DEBOUNCE_MS);
    expect(sent).toHaveLength(1);
    expect(sent[0].planets.verdant.workers.some((w) => w.id === merged.id && w.level === MERGED_LEVEL)).toBe(true);
  });
});
