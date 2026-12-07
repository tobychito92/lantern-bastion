import type { TowerId, TowerTierSpec } from './types';

export type EvolutionId = 'siege' | 'volley' | 'icebind' | 'brittle';
export interface TowerEvolution {
  id: EvolutionId;
  zh: string;
  en: string;
  tower: TowerId;
  tipZh: string;
  tipEn: string;
  color: number;
  cost: number;
  stats: Partial<TowerTierSpec>;
}
export const EVOLUTIONS: Record<EvolutionId, TowerEvolution> = {
  siege: { id: 'siege', tower: 'arrow', zh: '破甲重狙', en: 'Siege Marksman', color: 0xffa45e, cost: 100,
    tipZh: '射得遠，單發破甲 34%；射速較慢，適合重甲同首領。',
    tipEn: 'Long-range shot applies 34% armor break. Slower fire; best against armor.',
    stats: { range: 8.6, cooldown: .6, damage: 95, armorBreak: .34, armorBreakDuration: 3.4 } },
  volley: { id: 'volley', tower: 'arrow', zh: '多箭齊發', en: 'Fan Volley', color: 0xf6ce62, cost: 100,
    tipZh: '一輪最多射向 3 個目標；單箭較弱，不再破甲。',
    tipEn: 'Up to 3 distinct targets per volley. Lower damage per bolt; no armor break.',
    stats: { range: 6.9, cooldown: .45, damage: 36, armorBreak: 0 } },
  icebind: { id: 'icebind', tower: 'frost', zh: '定身冰封', en: 'Icebind', color: 0x79deff, cost: 105,
    tipZh: '凍停範圍內最多 4 個普通敵人 0.85 秒；首領只會減速。',
    tipEn: 'Freezes up to 4 regular enemies for 0.85s. Bosses are slowed, not frozen.',
    stats: { range: 5.6, cooldown: 1.2, damage: 23, slowPct: .48, slowDuration: 1.8, frostVuln: 0 } },
  brittle: { id: 'brittle', tower: 'frost', zh: '脆化增傷', en: 'Brittle Mark', color: 0xe4b6ff, cost: 105,
    tipZh: '凍印標記敵人 2.1 秒，令佢承受傷害 +45%；減速較弱。',
    tipEn: 'Marks enemies for 2.1s so they take 45% more damage. Weaker slow.',
    stats: { range: 6.4, cooldown: 1.05, damage: 26, slowPct: .31, slowDuration: 2.1, frostVuln: .45 } },
};
export const evolutionChoices = (tower: TowerId): TowerEvolution[] =>
  Object.values(EVOLUTIONS).filter(evolution => evolution.tower === tower);
