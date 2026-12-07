import type { EnemyRole, WaveDef, WaveGroup } from './types';

const PATTERNS: { zh: string; en: string; groups: [EnemyRole, number, number, number][] }[] = [
  { zh: '斥候前鋒', en: 'Scout advance', groups: [['scout', 10, 0, .82], ['swarm', 6, 7.2, .48]] },
  { zh: '鐵盾護送', en: 'Iron escort', groups: [['shield', 4, 0, 1.35], ['scout', 8, 2.5, .67], ['medic', 1, 5.2, 1.8]] },
  { zh: '飛翼越關', en: 'Glider raid', groups: [['glider', 5, 0, 1.05], ['swarm', 9, 3.5, .49], ['burrower', 3, 6, 1.38]] },
  { zh: '裂兵同戰鼓', en: 'Splitters and war drums', groups: [['splitter', 6, 0, .92], ['war_drum', 2, 2.5, 2.3], ['vanguard', 5, 7, .98]] },
  { zh: '霜岩巨像來襲', en: 'Frost Colossus assault', groups: [['swarm', 8, 0, .48], ['boss', 1, 3.7, 1], ['mist_beast', 4, 6, 1.05]] },
];

export function makeEndlessWave(index: number): WaveDef {
  const round = Math.max(0, Math.floor(index));
  const pattern = PATTERNS[round % PATTERNS.length];
  const countBoost = Math.min(2.5, round * .052);
  const bodyScale = Math.min(4.2, .93 + round * .088);
  const groups: WaveGroup[] = pattern.groups.map(([role, count, startAt, interval]) => ({
    role, lane: 0, startAt, delayBefore: 0,
    count: role === 'boss' ? 1 : Math.min(19, Math.round(count * (1 + countBoost))),
    interval: Math.max(.34, interval / (1 + Math.min(.75, round * .022))),
    hpMult: role === 'boss' ? Math.min(3.6, .68 + round * .071) : bodyScale,
  }));
  return {
    wave: round + 1,
    previewText: pattern.zh,
    previewEn: pattern.en,
    clearBonus: Math.min(160, 49 + round * 4 + (round % 5 === 4 ? 38 : 0)),
    groups,
  };
}

const KEY = 'lantern-bastion:endless-best-wave-v1';
export function readEndlessBest(): number {
  try { return Math.max(0, Number.parseInt(localStorage.getItem(KEY) ?? '', 10) || 0); }
  catch { return 0; }
}
export function storeEndlessBest(best: number): void {
  try { localStorage.setItem(KEY, String(best)); } catch { /* mode remains playable */ }
}
