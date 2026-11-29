import { LOG_LOGS_PER_PILE, WOOD_PRICE, WORLD_CONFIG } from './world';

/** Stored values for workers and trees: 0 is shown to players as level 1, 1 as level 2. */
export const BASE_LEVEL = 0;
export const MERGED_LEVEL = 1;

export const MERGE_COUNT = 15;
const MERGED_LOGS_MULT = 3;
const MERGED_PRICE_MULT = 3;

export function levelOf(item: { level?: number }): number {
  return item.level === MERGED_LEVEL ? MERGED_LEVEL : BASE_LEVEL;
}

export function logsPerTree(level: number): number {
  return level === MERGED_LEVEL ? LOG_LOGS_PER_PILE * MERGED_LOGS_MULT : LOG_LOGS_PER_PILE;
}

export function carryCapacity(level: number): number {
  return level === MERGED_LEVEL ? logsPerTree(level) : WORLD_CONFIG.carryCapacity;
}

export function logPrice(level: number): number {
  return level === MERGED_LEVEL ? WOOD_PRICE * MERGED_PRICE_MULT : WOOD_PRICE;
}

/** How many level 1 workers one worker counts as in the Income figure. */
export function incomeWeight(level: number): number {
  return level === MERGED_LEVEL ? MERGED_LOGS_MULT * MERGED_PRICE_MULT : 1;
}
