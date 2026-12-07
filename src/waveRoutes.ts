import type { LaneId, WaveDef } from './types';

export interface ApproachPreview {
  lane: LaneId;
  ground: boolean;
  gliders: boolean;
  firstUse: boolean;
}

/** Same default lane as enemy spawning; a lane can carry both ground and air units. */
export function getApproachPreview(waves: readonly WaveDef[], waveIndex: number): ApproachPreview[] {
  const groups = waves[waveIndex]?.groups ?? [];
  const seen = new Set(waves.slice(0, waveIndex).flatMap(wave =>
    wave.groups.filter(group => group.count > 0).map(group => group.lane ?? 0)));
  const lanes = new Map<LaneId, ApproachPreview>();
  for (const group of groups) {
    if (group.count < 1) continue;
    const lane = group.lane ?? 0;
    const route = lanes.get(lane) ?? { lane, ground: false, gliders: false, firstUse: !seen.has(lane) };
    if (group.role === 'glider') route.gliders = true;
    else route.ground = true;
    lanes.set(lane, route);
  }
  return [...lanes.values()].sort((a, b) => a.lane - b.lane);
}
