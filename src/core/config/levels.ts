export const BASE_LEVEL = 0;
export const MERGED_LEVEL = 1;
export const MAX_LEVEL = 4;
export const MERGE_COUNT = 3;
export const UNLOCK_COUNT = 45;
export const VALUE_MULT = 3.2;
export const TREE_LEVEL_COLORS = ['#22c55e', '#f97316', '#ef4444', '#3b82f6', '#eab308'];

export function levelOf(item: { level?: number }): number {
  const l = item.level ?? BASE_LEVEL;
  if (!Number.isFinite(l)) return BASE_LEVEL;
  return Math.max(BASE_LEVEL, Math.min(MAX_LEVEL, Math.floor(l)));
}

export function logsPerTree(_level: number): number {
  return 3;
}

export function carryCapacity(_level: number): number {
  return 3;
}

export function logPrice(level: number): number {
  return 2 * Math.pow(VALUE_MULT, levelOf({ level }));
}

export function levelMultiplier(level: number): number {
  return Math.pow(VALUE_MULT, levelOf({ level }));
}

export function incomeWeight(level: number): number {
  return Math.pow(VALUE_MULT, levelOf({ level }));
}
