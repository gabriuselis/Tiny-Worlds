import { BASE_LEVEL, MAX_LEVEL, MERGE_COUNT, UNLOCK_COUNT, levelOf } from './config/levels';
import { hireWorker } from './workers';
import { sellDeliveredLogs } from './wood';
import type { GameState, Role, Vec3, Worker } from './state';
import type { IdGenerator } from './ports';

export function countWorkers(state: GameState, role: Role, level: number): number {
  return state.planets.verdant.workers.filter((w) => w.role === role && levelOf(w) === level).length;
}

function unlockKey(role: Role, level: number): string {
  return `${role}:${level}`;
}

export function isMergeUnlocked(state: GameState, role: Role, level: number = BASE_LEVEL): boolean {
  if (!state.mergeUnlocks) state.mergeUnlocks = {};
  if (state.mergeUnlocks[unlockKey(role, level)]) return true;
  if (countWorkers(state, role, level) >= UNLOCK_COUNT) {
    state.mergeUnlocks[unlockKey(role, level)] = true;
    return true;
  }
  return false;
}

export function canMerge(state: GameState, role: Role, level: number = BASE_LEVEL): boolean {
  if (level >= MAX_LEVEL) return false;
  return isMergeUnlocked(state, role, level) && countWorkers(state, role, level) >= MERGE_COUNT;
}

/** The level a role's merge button reports on: the lowest mergeable level, else the first level still locked. */
export function mergeTargetLevel(state: GameState, role: Role): number {
  for (let level = BASE_LEVEL; level < MAX_LEVEL; level++) {
    if (canMerge(state, role, level)) return level;
  }
  for (let level = BASE_LEVEL; level < MAX_LEVEL; level++) {
    if (!isMergeUnlocked(state, role, level)) return level;
  }
  return BASE_LEVEL;
}

export function doMerge(state: GameState, role: Role, level: number, opts: { spawnDir?: Vec3; ids?: IdGenerator } = {}): Worker | undefined {
  if (!canMerge(state, role, level)) return undefined;
  const planet = state.planets.verdant;
  const consumed = new Set(planet.workers
    .filter((w) => w.role === role && levelOf(w) === level)
    .sort((a, b) => Number(b.state === 'idle' || b.state === 'waiting') - Number(a.state === 'idle' || a.state === 'waiting'))
    .slice(0, MERGE_COUNT));

  const merged = hireWorker(state, role, { ...opts, free: true });
  if (!merged) return undefined;
  merged.level = level + 1;

  const consumedIds = new Set<number>();
  for (const w of consumed) {
    consumedIds.add(w.id);
    sellDeliveredLogs(state, w.carryingLogs ?? 0, level);
  }
  for (const plot of planet.plots) {
    if (plot.reservedBy !== undefined && consumedIds.has(plot.reservedBy)) plot.reservedBy = undefined;
  }
  planet.workers.splice(0, planet.workers.length, ...planet.workers.filter((w) => !consumed.has(w)));
  return merged;
}

export function mergeWorkers(state: GameState, role: Role, levelOrOpts?: number | { spawnDir?: Vec3; ids?: IdGenerator }, opts: { spawnDir?: Vec3; ids?: IdGenerator } = {}): Worker | undefined {
  let level = BASE_LEVEL;
  let o = opts;
  if (typeof levelOrOpts === 'number') level = levelOrOpts;
  else if (levelOrOpts) { o = levelOrOpts; }
  // find lowest unlocked mergeable level if not specified? default level 0
  return doMerge(state, role, level, o);
}
