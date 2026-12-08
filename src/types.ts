import type { BattleSpeed, StageStars, TargetMode } from './combatRules';
export type GameScreen = 'title' | 'preview' | 'playing' | 'gameover' | 'victory';
export type BaseStageId = 'snow_bastion' | 'mirror_lake' | 'plum_pass';
export type NewStageId = 'jade_bamboo' | 'iron_forge' | 'cloud_temple' | 'salt_marsh' | 'sunken_ruins' | 'scarlet_city' | 'storm_citadel';
export type StageId = BaseStageId | NewStageId;
export type TowerId = 'arrow' | 'frost' | 'thunder' | 'blade' | 'bell' | 'mortar' | 'venom' | 'solar' | 'wind' | 'arcane';
export type EnemyRole = 'scout' | 'shield' | 'mirror_shield' | 'swarm' | 'mist_beast' | 'boss' | 'vanguard' | 'burrower' | 'medic' | 'glider' | 'splitter' | 'war_drum';
export type BossAbility = 'armor' | 'swarm' | 'haste';
export type BossPhase = 'march' | 'telegraph' | 'shield' | 'vulnerable';
export type LaneId = 0 | 1;

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SocketDef {
  id: number;
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface TowerTierSpec {
  level: 1 | 2 | 3;
  name: string;
  cost: number; // build cost for Lv1, upgrade cost for Lv2/Lv3
  desc: string;
  range: number;
  cooldown: number;
  damage: number;
  slowPct?: number;
  slowDuration?: number;
  frostVuln?: number;
  chainCount?: number;
  chainFalloff?: number;
  chainRadius?: number;
  stunDuration?: number;
  armorBreak?: number;
  armorBreakDuration?: number;
  buffRatePct?: number;
  buffDuration?: number;
  splashRadius?: number;
  poisonDps?: number;
  poisonSeconds?: number;
  eliteMult?: number;
  knockback?: number;
  targetLimit?: number;
  silenceSeconds?: number;
}

export interface TowerSpec {
  id: TowerId;
  title: string;
  shortRole: string;
  counterTag: string;
  accentColor: string;
  tiers: [TowerTierSpec, TowerTierSpec, TowerTierSpec];
}

export interface EnemySpec {
  role: EnemyRole;
  name: string;
  shortTag: string;
  guideDesc: string;
  baseHp: number;
  speed: number;
  gold: number;
  coreDamage: number;
  arrowMult: number;
  thunderMult: number;
  bladeMult: number;
}

export interface WaveGroup {
  role: EnemyRole;
  count: number;
  interval: number;
  delayBefore: number;
  hpMult: number;
  lane?: LaneId;
  startAt?: number; // Optional absolute time offset in seconds from wave start for simultaneous dual-lane waves
}

export interface WaveLaneBadge {
  kind: 'main' | 'north' | 'south' | 'east' | 'west' | 'dual';
  label: string;
}

export interface WaveDef {
  wave: number;
  previewText: string;
  previewEn?: string;
  laneBadges?: WaveLaneBadge[];
  counterTower?: TowerId;
  counterLabel?: string;
  clearBonus: number;
  groups: WaveGroup[];
}

export interface StageConfig {
  id: StageId;
  title: string;
  subtitle: string;
  summary: string;
  tag: string;
  startingGold: number;
  maxCoreHp: number;
  sockets: SocketDef[];
  waves: WaveDef[];
  cameraTarget: Vec3;
  cameraOffset: Vec3;
  corePos: Vec3;
  bossName?: string;
  bossAbility?: BossAbility;
  bossAccent?: number;
  readyHint: string;
  openingTip?: string;
  victoryTitle: string;
  victorySubtitle: string;
  victoryDesc: string;
  defeatTitle: string;
  defeatSubtitle: string;
  defeatDesc: string;
}

export type CompletedStagesMap = Record<StageId, boolean>;

export interface HudSnapshot {
  stageId: StageId;
  stageTitle: string;
  completedStages: CompletedStagesMap;
  stageStars: Partial<Record<StageId, StageStars>>;
  runStars: StageStars;
  beaconCooldown: number;
  beaconRemaining: number;
  callBonus: number;
  screen: GameScreen;
  gold: number;
  coreHp: number;
  maxCoreHp: number;
  wave: number;
  totalWaves: number;
  endless: boolean;
  endlessBest: number;
  wavesDefended: number;
  waveActive: boolean;
  prepRemaining: number;
  prepDuration: number;
  wavePreview: string;
  wavePreviewEn?: string;
  waveLaneBadges: WaveLaneBadge[];
  waveCounterTower?: TowerId;
  waveCounterLabel?: string;
  paused: boolean;
  speed: BattleSpeed;
  lowFx: boolean;
  kills: number;
  selectedSocketId: number | null;
  boss: {
    active: boolean;
    name: string;
    hp: number;
    maxHp: number;
    phase: BossPhase;
    ability?: BossAbility;
  } | null;
}

export interface DebugTowerInfo {
  evolution?: import("./evolutions").EvolutionId;
  socketId: number;
  towerId: TowerId;
  level: 1 | 2 | 3;
  bellBuffTimer: number;
  bellBuffPct: number;
  targetMode: TargetMode;
  damageDone: number;
}

export interface DebugEnemyInfo {
  id: number;
  role: EnemyRole;
  lane: LaneId;
  hp: number;
  maxHp: number;
  armorBreakTimer: number;
  armorBreakPct: number;
  slowTimer: number;
  stunTimer: number;
  frostMarkPct: number;
  shieldState: string;
  sprintState: string;
  silenced: boolean;
  underground: boolean;
  bossPhase?: BossPhase;
  poisoned: boolean;
}

export interface GameHandle {
  state: {
    stageId: StageId;
    screen: GameScreen;
    score: number;
    lives: number;
    gold: number;
    endless: boolean;
    endlessBest: number;
    wave: number;
    waveActive: boolean;
    speed: BattleSpeed;
    runStars: StageStars;
    beaconCooldown: number;
    beaconRemaining: number;
    prepRemaining: number;
    upcomingApproaches: ReturnType<typeof import("./waveRoutes").getApproachPreview>;
    lowFx: boolean;
    towersBuilt: number;
    enemiesAlive: number;
    kills: number;
    player: { x: number; y: number; z: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  deploy(): void;
  startEndless(): void;
  selectStage(stageId: StageId): void;
  startWave(): void;
  callWaveEarly(): boolean;
  setTargetMode(socketId: number, mode: TargetMode): boolean;
  buildTower(socketId: number, towerId: TowerId): boolean;
  upgradeTower(socketId: number): boolean;
  evolveTower(socketId: number, evolution: import("./evolutions").EvolutionId): boolean;
  sellTower(socketId: number): boolean;
  selectSocket(socketId: number | null): void;
  toggleLowFx(): boolean;
  restart(): void;
  getTowersInfo(): DebugTowerInfo[];
  getEnemiesInfo(): DebugEnemyInfo[];
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
      };
      gamepad?: unknown;
      multiplayer?: unknown;
    };
  }
}
