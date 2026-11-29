import Decimal from 'break_infinity.js';

export const BLESSING_CYCLES = 6;
export const BLESSING_CYCLE_COST_MULT = 2.5;

export interface BlessingConfig {
  id: string;
  title: string;
  description: string;
  woodCost: Decimal;
  effect: 'woodValue' | 'planters' | 'lumberjacks' | 'carrierSpeed' | 'carriers' | 'woodValue2';
}

const BASE_BLESSINGS: { id: string; title: string; description: string; woodCost: number; effect: BlessingConfig['effect'] }[] = [
  { id: 'woodValue', title: '2x Wood Value', description: 'Doubles credits per log', woodCost: 25000, effect: 'woodValue' },
  { id: 'planters', title: '+25 Planters', description: 'Adds 25 Planter workers', woodCost: 27000, effect: 'planters' },
  { id: 'lumberjacks', title: '+25 Lumberjacks', description: 'Adds 25 Lumberjack workers', woodCost: 29000, effect: 'lumberjacks' },
  { id: 'carrierSpeed', title: '2x Carrier Speed', description: 'Doubles carrier movement and pickup speed', woodCost: 30000, effect: 'carrierSpeed' },
  { id: 'carriers', title: '+25 Carriers', description: 'Adds 25 Carrier workers', woodCost: 31000, effect: 'carriers' },
  { id: 'woodValue2', title: '2x Wood Value', description: 'Doubles credits per log again', woodCost: 52000, effect: 'woodValue2' },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];

function round(n: number): number {
  return Math.round(n);
}

export const BLESSINGS: BlessingConfig[] = [];
for (let cycle = 1; cycle <= BLESSING_CYCLES; cycle++) {
  for (const base of BASE_BLESSINGS) {
    const id = cycle === 1 ? base.id : `${base.id}_c${cycle}`;
    const title = cycle === 1 ? base.title : `${base.title} ${ROMAN[cycle]}`;
    const cost = round(base.woodCost * Math.pow(BLESSING_CYCLE_COST_MULT, cycle - 1));
    BLESSINGS.push({
      id,
      title,
      description: base.description,
      woodCost: new Decimal(cost),
      effect: base.effect,
    });
  }
}

export function getBlessing(id: string): BlessingConfig | undefined {
  return BLESSINGS.find((b) => b.id === id);
}

export function blessingsList(): BlessingConfig[] {
  return [...BLESSINGS];
}

export function blessingWoodCost(id: string): Decimal {
  const b = getBlessing(id);
  return b ? b.woodCost : new Decimal(0);
}