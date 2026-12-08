import type { StageId } from './types';

export const TARGET_MODES = ['front','health','fast','shield'] as const;
export type TargetMode = typeof TARGET_MODES[number] | 'auto';
export type BattleSpeed = 1 | 2 | 3;
export const nextBattleSpeed = (speed: BattleSpeed): BattleSpeed => speed === 1 ? 2 : speed === 2 ? 3 : 1;
export const earlyWaveGold = (remaining: number): number =>
  Number.isFinite(remaining) ? Math.min(21, Math.max(0, Math.floor(remaining * 1.5))) : 0;
export const BEACON_SECONDS = 6;
export const BEACON_COOLDOWN = 34;
export const BEACON_RATE = .35;
export const bellSurcharge = (alreadyBuilt: number): number => Math.min(60, Math.max(0, alreadyBuilt) * 20);

type TargetProfile = { id: number; lane: number; progress: number; hp: number; speed: number; routeLength: number; shield: boolean };

export function compareTargets(a: TargetProfile, b: TargetProfile, mode: TargetMode): number {
  const nearGate = a.lane === b.lane ? b.progress - a.progress :
    a.routeLength * (1 - a.progress) - b.routeLength * (1 - b.progress);
  const preference = mode === 'health' ? b.hp-a.hp : mode === 'fast' ? b.speed-a.speed :
    mode === 'shield' ? Number(b.shield)-Number(a.shield) : 0;
  return preference || nearGate || a.id-b.id;
}

export type StageStars = 0 | 1 | 2 | 3;

export function assessStars(hp: number, maxHp: number): StageStars {
  if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || hp <= 0 || maxHp <= 0) return 0;
  return hp >= maxHp ? 3 : hp >= Math.ceil(maxHp*.60) ? 2 : 1;
}

const STAR_KEY = 'lantern-bastion:campaign-stars-v1';
export function readStageStars(): Partial<Record<StageId, StageStars>> {
  try {
    const raw = JSON.parse(localStorage.getItem(STAR_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([,value]) => value === 1 || value === 2 || value === 3));
  } catch { return {}; }
}
export function storeStageStars(best: Partial<Record<StageId, StageStars>>): void {
  try { localStorage.setItem(STAR_KEY, JSON.stringify(best)); } catch { /* local persistence is optional */ }
}
