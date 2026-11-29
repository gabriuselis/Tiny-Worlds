import { BASE_LEVEL, MERGED_LEVEL, MERGE_COUNT, levelOf } from './config/levels';
import { hireWorker } from './workers';
import { sellDeliveredLogs } from './wood';
import type { GameState, Role, Vec3, Worker } from './state';
import type { IdGenerator } from './ports';

export function countWorkers(state: GameState, role: Role, level: number): number {
  return state.planets.verdant.workers.filter((w) => w.role === role && levelOf(w) === level).length;
}

export function isMergeUnlocked(state: GameState, role: Role): boolean {
  return role === 'planter' || countWorkers(state, 'planter', MERGED_LEVEL) > 0;
}

export function canMerge(state: GameState, role: Role): boolean {
  return isMergeUnlocked(state, role) && countWorkers(state, role, BASE_LEVEL) >= MERGE_COUNT;
}

function isResting(w: Worker): boolean {
  return w.state === 'idle' || w.state === 'waiting';
}

/** Replace MERGE_COUNT level 1 workers of one role with a single level 2 worker. */
export function mergeWorkers(
  state: GameState,
  role: Role,
  opts: { spawnDir?: Vec3; ids?: IdGenerator } = {},
): Worker | undefined {
  if (!canMerge(state, role)) return undefined;
  const planet = state.planets.verdant;
  const consumed = new Set(planet.workers
    .filter((w) => w.role === role && levelOf(w) === BASE_LEVEL)
    .sort((a, b) => Number(isResting(b)) - Number(isResting(a)))
    .slice(0, MERGE_COUNT));

  // Created before removal so its id can never repeat a consumed worker's id.
  const merged = hireWorker(state, role, { ...opts, free: true });
  if (!merged) return undefined;
  merged.level = MERGED_LEVEL;

  const consumedIds = new Set<number>();
  for (const w of consumed) {
    consumedIds.add(w.id);
    sellDeliveredLogs(state, w.carryingLogs ?? 0, BASE_LEVEL);
  }
  for (const plot of planet.plots) {
    if (plot.reservedBy !== undefined && consumedIds.has(plot.reservedBy)) plot.reservedBy = undefined;
  }
  // Spliced in place so holders of the array keep seeing the live roster.
  planet.workers.splice(0, planet.workers.length, ...planet.workers.filter((w) => !consumed.has(w)));
  return merged;
}
