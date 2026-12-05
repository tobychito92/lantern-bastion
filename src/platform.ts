import { STAGE_ORDER } from './config';
import { CompletedStagesMap, StageId } from './types';

const memoryStore = new Map<string, unknown>();
const STORAGE_PREFIX = 'lantern_bastion_';

export async function saveRecord<T>(key: string, value: T): Promise<void> {
  memoryStore.set(key, value);
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(value));
  } catch {
    // Sandboxed iframe ignores localStorage safely
  }
  if (window.pillowfort?.storage) {
    try {
      await window.pillowfort.storage.set(key, value);
    } catch {
      // Fallback already persisted above
    }
  }
}

export async function loadRecord<T>(key: string, fallback: T): Promise<T> {
  if (window.pillowfort?.storage) {
    try {
      const res = await Promise.race([
        window.pillowfort.storage.get<T>(key, fallback),
        new Promise<T>((resolve) => setTimeout(() => resolve(fallback), 350)),
      ]);
      if (res !== null && res !== undefined) {
        return res;
      }
    } catch {
      // Fall through to localStorage / memory
    }
  }
  if (memoryStore.has(key)) {
    return memoryStore.get(key) as T;
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Sandboxed iframe ignores localStorage safely
  }
  return fallback;
}

export const DEFAULT_COMPLETED_STAGES = Object.fromEntries(STAGE_ORDER.map(id=>[id,false])) as CompletedStagesMap;
export async function loadCompletedStages(): Promise<CompletedStagesMap> {
  const old = await loadRecord<Partial<CompletedStagesMap>>('completed_stages', {});
  return Object.fromEntries(STAGE_ORDER.map(id=>[id, Boolean(old?.[id])])) as CompletedStagesMap;
}

export async function markStageCompleted(stageId: StageId): Promise<CompletedStagesMap> {
  const current = await loadCompletedStages();
  const next: CompletedStagesMap = {
    ...current,
    [stageId]: true,
  };
  await saveRecord('completed_stages', next);
  return next;
}

const LOW_FX_PREF_KEY = 'lantern_bastion_low_fx';

export function loadLowFxPreference(): boolean {
  try {
    return window.localStorage.getItem(LOW_FX_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveLowFxPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(LOW_FX_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // Sandboxed iframe ignores localStorage safely
  }
}

