import { EXTRA_ENEMIES, EXTRA_ENEMY_ORDER, EXTRA_TOWERS, EXTRA_TOWER_ORDER } from './campaignUnits';
import { CAMPAIGN_STAGE_ORDER, CAMPAIGN_STAGES } from './campaignConfig';
import { EnemyRole, EnemySpec, SocketDef, StageConfig, StageId, TowerId, TowerSpec, Vec3, WaveDef } from './types';

export const MAX_CORE_HP = 20;
export const STARTING_GOLD = 180;
export const SELL_REFUND_RATE = 0.7;

export const TOWER_ORDER: TowerId[] = ['arrow', 'frost', 'thunder', 'blade', 'bell', ...EXTRA_TOWER_ORDER];
export const ENEMY_ORDER: EnemyRole[] = ['scout', 'shield', 'mirror_shield', 'swarm', 'mist_beast', ...EXTRA_ENEMY_ORDER, 'boss'];

export const PATH_WAYPOINTS: Vec3[] = [
  { x: -10.5, y: 1.4, z: -7.8 },
  { x: -3.0, y: 1.4, z: -7.8 },
  { x: 2.8, y: 1.05, z: -6.5 },
  { x: 4.2, y: 0.7, z: -2.5 },
  { x: -4.8, y: 0.7, z: -1.8 },
  { x: -6.5, y: 0.35, z: 3.2 },
  { x: 1.5, y: 0.0, z: 4.4 },
  { x: 8.8, y: 0.0, z: 4.4 },
];

export const BUILD_SOCKETS: SocketDef[] = [
  { id: 0, x: -6.8, y: 1.4, z: -5.1, label: '北嶺哨台' },
  { id: 1, x: -0.2, y: 1.4, z: -5.2, label: '雪坡高台' },
  { id: 2, x: 6.6, y: 0.7, z: -4.6, label: '東崖築台' },
  { id: 3, x: 0.8, y: 0.7, z: 0.7, label: '中庭要衝' },
  { id: 4, x: -2.8, y: 0.7, z: -4.2, label: '寒谷內台' },
  { id: 5, x: -8.4, y: 0.7, z: 0.6, label: '西嶺轉角' },
  { id: 6, x: -3.2, y: 0.0, z: 1.5, label: '下坡石台' },
  { id: 7, x: 3.6, y: 0.0, z: 1.8, label: '門前衛台' },
  { id: 8, x: -1.2, y: 0.0, z: 7.1, label: '南垣望台' },
];

export const TOWERS: Record<TowerId, TowerSpec> = {
  ...EXTRA_TOWERS,
  arrow: {
    id: 'arrow',
    title: '穿雲箭樓',
    shortRole: '速射單體 • 克制斥候',
    counterTag: '剋斥候／破盾後集火',
    accentColor: '#fcd34d',
    tiers: [
      {
        level: 1,
        name: '穿雲箭樓',
        cost: 70,
        desc: '高射速單體弩箭，對疾行斥候造成額外 35% 傷害；首波開局首選。',
        range: 5.6,
        cooldown: 0.52,
        damage: 22,
      },
      {
        level: 2,
        name: '雙弦連弩',
        cost: 65,
        desc: '銅製雙弓射速提升，射程擴大並加掛暖燈。',
        range: 6.3,
        cooldown: 0.42,
        damage: 34,
      },
      {
        level: 3,
        name: '龍吟重弩',
        cost: 110,
        desc: '朱金重樓靈箭，破甲使目標受擊傷害 +15%（不疊加）。',
        range: 7.2,
        cooldown: 0.33,
        damage: 52,
        armorBreak: 0.15,
        armorBreakDuration: 2.2,
      },
    ],
  },
  frost: {
    id: 'frost',
    title: '霜燈塔',
    shortRole: '範圍緩速 • 控場輔助',
    counterTag: '剋霧羽獸衝刺／群怪緩速',
    accentColor: '#67e8f9',
    tiers: [
      {
        level: 1,
        name: '霜燈塔',
        cost: 85,
        desc: '釋放寒霜脈衝，減速範圍內敵軍 38% 利於集火。',
        range: 4.6,
        cooldown: 1.1,
        damage: 10,
        slowPct: 0.38,
        slowDuration: 2.4,
      },
      {
        level: 2,
        name: '寒環冰燈',
        cost: 75,
        desc: '懸浮冰環擴張凍域，減速強化至 48%。',
        range: 5.3,
        cooldown: 0.95,
        damage: 18,
        slowPct: 0.48,
        slowDuration: 2.8,
      },
      {
        level: 3,
        name: '雪蓮玄塔',
        cost: 120,
        desc: '雙環霜蓮重緩 56%，並使受凍敵軍承受傷害 +25%。',
        range: 6.1,
        cooldown: 0.85,
        damage: 28,
        slowPct: 0.56,
        slowDuration: 3.2,
        frostVuln: 0.25,
      },
    ],
  },
  thunder: {
    id: 'thunder',
    title: '落雷台',
    shortRole: '連鎖雷擊 • 克制群怪',
    counterTag: '剋寒霜群蟲／玄鐵盾衛',
    accentColor: '#c4b5fd',
    tiers: [
      {
        level: 1,
        name: '落雷台',
        cost: 110,
        desc: '喚起最多 3 次連鎖雷弧，擅長清剿蟲群與盾衛。',
        range: 5.2,
        cooldown: 1.35,
        damage: 32,
        chainCount: 3,
        chainFalloff: 0.8,
        chainRadius: 3.4,
      },
      {
        level: 2,
        name: '三柱引雷',
        cost: 90,
        desc: '三柱銅角增幅雷壓，彈射至 4 個目標並提升傷害。',
        range: 5.8,
        cooldown: 1.15,
        damage: 48,
        chainCount: 4,
        chainFalloff: 0.85,
        chainRadius: 3.8,
      },
      {
        level: 3,
        name: '九霄天雷台',
        cost: 140,
        desc: '四龍金柱劈落 6 連天雷，並附帶短暫麻痺定身。',
        range: 6.5,
        cooldown: 0.95,
        damage: 72,
        chainCount: 6,
        chainFalloff: 0.88,
        chainRadius: 4.2,
        stunDuration: 0.22,
      },
    ],
  },
  blade: {
    id: 'blade',
    title: '旋刃機關',
    shortRole: '短距破甲輔助 • 剋盾衛／重甲',
    counterTag: '破甲輔助 • 剋鏡盾衛／盾衛',
    accentColor: '#fb923c',
    tiers: [
      {
        level: 1,
        name: '旋刃機關',
        cost: 80,
        desc: '短距破甲輔助塔，施加「破甲」+25% 易傷並瓦解盾衛減傷；需搭配箭樓或落雷收割（單靠旋刃與鳴鐘難擋首波斥候）。',
        range: 3.2,
        cooldown: 0.88,
        damage: 16,
        armorBreak: 0.25,
        armorBreakDuration: 3.4,
      },
      {
        level: 2,
        name: '雙輪絞刃',
        cost: 75,
        desc: '雙層逆轉月刃擴大斬距至 3.5，破甲易傷強化至 +30%（刷新不疊加）。',
        range: 3.5,
        cooldown: 0.76,
        damage: 24,
        armorBreak: 0.30,
        armorBreakDuration: 3.8,
      },
      {
        level: 3,
        name: '破甲天機輪',
        cost: 115,
        desc: '四刃雙輪高頻絞殺，破甲易傷提升至 +38%，重創重甲與鏡盾（不疊加）。',
        range: 3.9,
        cooldown: 0.66,
        damage: 34,
        armorBreak: 0.38,
        armorBreakDuration: 4.2,
      },
    ],
  },
  bell: {
    id: 'bell',
    title: '鳴鐘臺',
    shortRole: '定時鼓舞 • 鄰塔提速 +15%',
    counterTag: '輔助鄰塔 +15% 攻速（不疊加）',
    accentColor: '#fbbf24',
    tiers: [
      {
        level: 1,
        name: '鳴鐘臺',
        cost: 95,
        desc: '每 5.0s 鳴響銅鐘，使 4.4 範圍內攻擊塔攻速 +15% 持續 3.2s（不疊加，需先有主輸出塔再配合建造）。',
        range: 4.4,
        cooldown: 5.0,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 3.2,
      },
      {
        level: 2,
        name: '金銘鐘樓',
        cost: 80,
        desc: '重簷鐘樓擴大鼓舞範圍至 5.2，每 4.6s 鳴鐘提供 3.8s +15% 攻速（不疊加）。',
        range: 5.2,
        cooldown: 4.6,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 3.8,
      },
      {
        level: 3,
        name: '震霄巨鐘臺',
        cost: 120,
        desc: '宏鐘覆蓋廣域 6.0，每 4.2s 鳴鐘持續 4.1s（近常駐 +15% 攻速，不疊加）。',
        range: 6.0,
        cooldown: 4.2,
        damage: 0,
        buffRatePct: 0.15,
        buffDuration: 4.1,
      },
    ],
  },
};

export const ENEMIES: Record<EnemyRole, EnemySpec> = {
  ...EXTRA_ENEMIES,
  scout: {
    role: 'scout',
    name: '疾影斥候',
    shortTag: '高速輕甲 • 弱點：穿雲箭樓',
    guideDesc: '移動迅速、血量偏低，受穿雲箭樓額外 35% 傷害；首波切記先造箭樓應對。',
    baseHp: 52,
    speed: 3.55,
    gold: 10,
    coreDamage: 1,
    arrowMult: 1.35,
    thunderMult: 1.0,
    bladeMult: 1.0,
  },
  shield: {
    role: 'shield',
    name: '玄鐵盾衛',
    shortTag: '重甲盾兵 • 弱點：旋刃破甲／落雷',
    guideDesc: '厚重鎧甲減免箭矢傷害，宜用落雷台或旋刃機關破甲。',
    baseHp: 185,
    speed: 1.6,
    gold: 18,
    coreDamage: 2,
    arrowMult: 0.65,
    thunderMult: 1.2,
    bladeMult: 1.15,
  },
  mirror_shield: {
    role: 'mirror_shield',
    name: '鏡盾衛',
    shortTag: '持鏡抗箭 • 弱點：旋刃破甲／垂盾破綻',
    guideDesc: '舉盾時大幅抵禦正面箭矢與雷弧，但會週期性垂盾換氣露出破綻；或以旋刃機關直接施加「破甲」瓦解護盾。',
    baseHp: 195,
    speed: 1.52,
    gold: 22,
    coreDamage: 2,
    arrowMult: 0.38,
    thunderMult: 0.78,
    bladeMult: 1.2,
  },
  swarm: {
    role: 'swarm',
    name: '寒霜群蟲',
    shortTag: '密集蟲群 • 弱點：落雷／霜燈／旋刃',
    guideDesc: '成群結隊湧入，單體血薄，懼怕連鎖雷擊與範圍斬擊。',
    baseHp: 28,
    speed: 3.05,
    gold: 5,
    coreDamage: 1,
    arrowMult: 1.0,
    thunderMult: 1.25,
    bladeMult: 1.1,
  },
  mist_beast: {
    role: 'mist_beast',
    name: '霧羽獸',
    shortTag: '過彎突進 • 弱點：霜燈緩速／集火',
    guideDesc: '四足雪獸，過彎後會短暫伏身蓄力並加速衝刺；可正常被地面塔鎖定與霜燈塔緩速。',
    baseHp: 135,
    speed: 2.35,
    gold: 16,
    coreDamage: 2,
    arrowMult: 1.0,
    thunderMult: 1.0,
    bladeMult: 1.0,
  },
  boss: {
    role: 'boss',
    name: '霜岩巨像',
    shortTag: '首領巨獸 • 結盾減傷後進入破防易傷',
    guideDesc: '蓄力結盾期間減傷並緩速鄰近防禦塔，護盾結束後進入核心破防易傷期，務必抓緊集火（紅梅古關由紅羽鎮關者鎮守）。',
    baseHp: 2400,
    speed: 1.05,
    gold: 150,
    coreDamage: 10,
    arrowMult: 1.0,
    thunderMult: 1.0,
    bladeMult: 1.0,
  },
};

export const WAVES: WaveDef[] = [
  {
    wave: 1,
    previewText: '斥候 ×10',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'arrow',
    counterLabel: '穿雲箭樓速射（勿單靠鳴鐘＋旋刃）',
    clearBonus: 45,
    groups: [{ role: 'scout', count: 10, interval: 0.95, delayBefore: 0, hpMult: 1.0 }],
  },
  {
    wave: 2,
    previewText: '斥候 ×8 • 盾衛 ×4',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'thunder',
    counterLabel: '落雷／旋刃破甲',
    clearBonus: 55,
    groups: [
      { role: 'scout', count: 8, interval: 0.85, delayBefore: 0, hpMult: 1.08 },
      { role: 'shield', count: 4, interval: 1.6, delayBefore: 1.2, hpMult: 1.0 },
    ],
  },
  {
    wave: 3,
    previewText: '群蟲 ×16 • 斥候 ×6',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'thunder',
    counterLabel: '落雷清群',
    clearBonus: 65,
    groups: [
      { role: 'swarm', count: 8, interval: 0.36, delayBefore: 0, hpMult: 1.0 },
      { role: 'scout', count: 6, interval: 0.75, delayBefore: 1.5, hpMult: 1.15 },
      { role: 'swarm', count: 8, interval: 0.36, delayBefore: 1.2, hpMult: 1.05 },
    ],
  },
  {
    wave: 4,
    previewText: '鏡盾衛 ×2 • 盾衛 ×4 • 群蟲 ×12',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'blade',
    counterLabel: '旋刃破甲輔助',
    clearBonus: 75,
    groups: [
      { role: 'shield', count: 4, interval: 1.35, delayBefore: 0, hpMult: 1.12 },
      { role: 'mirror_shield', count: 2, interval: 1.5, delayBefore: 0.8, hpMult: 1.05 },
      { role: 'swarm', count: 12, interval: 0.34, delayBefore: 1.0, hpMult: 1.1 },
      { role: 'scout', count: 6, interval: 0.65, delayBefore: 1.0, hpMult: 1.2 },
    ],
  },
  {
    wave: 5,
    previewText: '霧羽獸 ×3 • 鏡盾衛 ×3 • 盾衛 ×5',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'frost',
    counterLabel: '霜燈緩速抑衝',
    clearBonus: 90,
    groups: [
      { role: 'scout', count: 10, interval: 0.58, delayBefore: 0, hpMult: 1.28 },
      { role: 'mirror_shield', count: 3, interval: 1.35, delayBefore: 0.8, hpMult: 1.15 },
      { role: 'shield', count: 5, interval: 1.2, delayBefore: 0.8, hpMult: 1.22 },
      { role: 'mist_beast', count: 3, interval: 1.4, delayBefore: 1.0, hpMult: 1.1 },
      { role: 'swarm', count: 10, interval: 0.32, delayBefore: 1.0, hpMult: 1.18 },
    ],
  },
  {
    wave: 6,
    previewText: '霧羽獸 ×4 • 鏡盾衛 ×4 • 群蟲 ×20',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'thunder',
    counterLabel: '落雷＋霜燈控場',
    clearBonus: 105,
    groups: [
      { role: 'swarm', count: 10, interval: 0.3, delayBefore: 0, hpMult: 1.25 },
      { role: 'mirror_shield', count: 4, interval: 1.2, delayBefore: 0.8, hpMult: 1.25 },
      { role: 'shield', count: 6, interval: 1.1, delayBefore: 0.8, hpMult: 1.32 },
      { role: 'mist_beast', count: 4, interval: 1.25, delayBefore: 0.8, hpMult: 1.22 },
      { role: 'swarm', count: 10, interval: 0.28, delayBefore: 0.8, hpMult: 1.28 },
      { role: 'scout', count: 8, interval: 0.55, delayBefore: 0.8, hpMult: 1.35 },
    ],
  },
  {
    wave: 7,
    previewText: '鏡盾衛 ×5 • 霧羽獸 ×5 • 盾衛 ×9',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'bell',
    counterLabel: '鳴鐘提速＋旋刃破甲',
    clearBonus: 125,
    groups: [
      { role: 'shield', count: 5, interval: 1.0, delayBefore: 0, hpMult: 1.42 },
      { role: 'mirror_shield', count: 5, interval: 1.1, delayBefore: 0.7, hpMult: 1.35 },
      { role: 'mist_beast', count: 5, interval: 1.15, delayBefore: 0.8, hpMult: 1.32 },
      { role: 'scout', count: 14, interval: 0.48, delayBefore: 0.8, hpMult: 1.45 },
      { role: 'swarm', count: 18, interval: 0.26, delayBefore: 0.8, hpMult: 1.35 },
      { role: 'shield', count: 4, interval: 0.95, delayBefore: 1.0, hpMult: 1.48 },
    ],
  },
  {
    wave: 8,
    previewText: '霜岩巨像（首領）• 鏡盾／霧羽護衛',
    laneBadges: [{ kind: 'main', label: '雪山主道' }],
    counterTower: 'arrow',
    counterLabel: '破防期箭樓＋落雷集火',
    clearBonus: 0,
    groups: [
      { role: 'mirror_shield', count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.4 },
      { role: 'shield', count: 2, interval: 1.1, delayBefore: 0.6, hpMult: 1.5 },
      { role: 'boss', count: 1, interval: 1.0, delayBefore: 1.4, hpMult: 1.0 },
      { role: 'mist_beast', count: 4, interval: 1.3, delayBefore: 1.6, hpMult: 1.35 },
      { role: 'swarm', count: 14, interval: 0.3, delayBefore: 1.8, hpMult: 1.45 },
      { role: 'scout', count: 8, interval: 0.55, delayBefore: 1.5, hpMult: 1.55 },
    ],
  },
];

// ============================================================================
// Stage 2: 《鏡湖棧橋》 (Mirror Lake Trestle) — Dual-lane route puzzle
// ============================================================================

export const LAKE_MERGE_POINT: Vec3 = { x: 2.8, y: 0.52, z: 0.4 };

// North Lane (lane: 0) — from NW ferry gate across upper trestle to merge pavilion
export const LAKE_NORTH_PRE_WAYPOINTS: Vec3[] = [
  { x: -11.2, y: 0.52, z: -7.2 },
  { x: -6.8, y: 0.52, z: -7.2 },
  { x: -2.5, y: 0.52, z: -6.4 },
  { x: 0.7, y: 0.52, z: -2.5 },
  LAKE_MERGE_POINT,
];

// South Lane (lane: 1) — from SW shoal gate across lower trestle to merge pavilion
export const LAKE_SOUTH_PRE_WAYPOINTS: Vec3[] = [
  { x: -11.2, y: 0.52, z: 4.8 },
  { x: -6.8, y: 0.52, z: 5.8 },
  { x: -2.5, y: 0.52, z: 5.8 },
  { x: 0.7, y: 0.52, z: 3.3 },
  LAKE_MERGE_POINT,
];

// Shared post-merge timber causeway from merge pavilion to warm lantern core gate
export const LAKE_POST_WAYPOINTS: Vec3[] = [
  LAKE_MERGE_POINT,
  { x: 6.4, y: 0.52, z: 2.0 },
  { x: 9.8, y: 0.52, z: 3.6 },
];

export const LAKE_SOCKETS: SocketDef[] = [
  // North-lane exclusive sockets (cannot reach South lane)
  { id: 0, x: -8.0, y: 0.52, z: -4.6, label: '北岸橋頭 (北路)' },
  { id: 1, x: -3.0, y: 0.52, z: -8.8, label: '北棧曲墩 (北路)' },
  { id: 2, x: -1.4, y: 0.52, z: -4.1, label: '翠嶼北哨 (北路)' },
  // South-lane exclusive sockets (cannot reach North lane)
  { id: 3, x: -8.0, y: 0.52, z: 2.3, label: '南汀橋頭 (南路)' },
  { id: 4, x: -3.0, y: 0.52, z: 8.2, label: '南棧月墩 (南路)' },
  { id: 5, x: -1.4, y: 0.52, z: 5.0, label: '寒汀南哨 (南路)' },
  // Two shared-coverage sockets near the merge pavilion (cover both lanes / merged choke)
  { id: 6, x: 0.1, y: 0.52, z: 0.3, label: '匯流前樞 (雙路共用)' },
  { id: 7, x: 5.8, y: 0.52, z: -0.3, label: '水榭後衛 (雙路共用)' },
];

export const LAKE_WAVES: WaveDef[] = [
  {
    wave: 1,
    previewText: '北路試探：斥候 ×8',
    laneBadges: [{ kind: 'north', label: '北橋來襲' }],
    counterTower: 'arrow',
    counterLabel: '穿雲箭樓速射（勿單靠鳴鐘＋旋刃）',
    clearBonus: 60,
    groups: [
      { role: 'scout', count: 8, interval: 0.95, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 0 },
    ],
  },
  {
    wave: 2,
    previewText: '南路破浪：鏡盾衛 ×1 • 盾衛 ×2 • 斥候 ×6',
    laneBadges: [{ kind: 'south', label: '南橋來襲' }],
    counterTower: 'blade',
    counterLabel: '旋刃破甲輔助',
    clearBonus: 75,
    groups: [
      { role: 'shield', count: 2, interval: 1.45, delayBefore: 0, hpMult: 1.0, lane: 1, startAt: 0 },
      { role: 'mirror_shield', count: 1, interval: 1.5, delayBefore: 0, hpMult: 1.0, lane: 1, startAt: 3.1 },
      { role: 'scout', count: 6, interval: 0.85, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 4.5 },
    ],
  },
  {
    wave: 3,
    previewText: '雙橋齊進：群蟲 ×16 • 鏡盾衛 ×2',
    laneBadges: [{ kind: 'dual', label: '南北雙橋' }],
    counterTower: 'thunder',
    counterLabel: '落雷清群＋匯流守備',
    clearBonus: 85,
    groups: [
      { role: 'swarm', count: 8, interval: 0.42, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 0 },
      { role: 'swarm', count: 8, interval: 0.42, delayBefore: 0, hpMult: 1.0, lane: 1, startAt: 0 },
      { role: 'scout', count: 5, interval: 0.72, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 3.8 },
      { role: 'mirror_shield', count: 2, interval: 1.55, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 3.8 },
      { role: 'shield', count: 1, interval: 1.4, delayBefore: 0, hpMult: 1.08, lane: 1, startAt: 6.8 },
    ],
  },
  {
    wave: 4,
    previewText: '南北輪攻：霧羽獸 ×4 • 鏡盾衛 ×2',
    laneBadges: [{ kind: 'dual', label: '南北輪攻' }],
    counterTower: 'frost',
    counterLabel: '霜燈緩速抑衝',
    clearBonus: 95,
    groups: [
      { role: 'shield', count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.15, lane: 1, startAt: 0 },
      { role: 'mirror_shield', count: 2, interval: 1.4, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 2.5 },
      { role: 'swarm', count: 8, interval: 0.36, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 4.0 },
      { role: 'mist_beast', count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.08, lane: 0, startAt: 4.8 },
      { role: 'scout', count: 6, interval: 0.62, delayBefore: 0, hpMult: 1.2, lane: 0, startAt: 7.4 },
      { role: 'shield', count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.18, lane: 0, startAt: 9.2 },
      { role: 'mist_beast', count: 2, interval: 1.3, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 10.6 },
    ],
  },
  {
    wave: 5,
    previewText: '鏡湖決戰：雙路總攻 • 鏡盾 ×4 • 霧羽 ×4',
    laneBadges: [{ kind: 'dual', label: '雙橋總攻' }],
    counterTower: 'bell',
    counterLabel: '鳴鐘＋旋刃＋水榭集火',
    clearBonus: 0,
    groups: [
      { role: 'shield', count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 0, startAt: 0 },
      { role: 'shield', count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 1, startAt: 0.3 },
      { role: 'mirror_shield', count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 2.6 },
      { role: 'mirror_shield', count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 2.9 },
      { role: 'swarm', count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.24, lane: 0, startAt: 5.5 },
      { role: 'swarm', count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.24, lane: 1, startAt: 5.8 },
      { role: 'mist_beast', count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 9.2 },
      { role: 'mist_beast', count: 2, interval: 1.25, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 9.5 },
      { role: 'scout', count: 6, interval: 0.5, delayBefore: 0, hpMult: 1.32, lane: 0, startAt: 12.0 },
      { role: 'scout', count: 6, interval: 0.5, delayBefore: 0, hpMult: 1.32, lane: 1, startAt: 12.3 },
    ],
  },
];

// ============================================================================
// Stage 3: 《紅梅古關》 (Red Plum Ancient Pass) — Stepped East Front + West Ravine Flank
// ============================================================================

export const PASS_MERGE_POINT: Vec3 = { x: 6.2, y: 0.14, z: 2.6 };

// Eastern Front Stepped Terrace (lane: 0) — long descending stone stairs & two dry-stone watch pockets
export const PASS_EAST_PRE_WAYPOINTS: Vec3[] = [
  { x: -2.2, y: 2.35, z: -8.6 }, // Upper Northern Pass Arch
  { x: 4.4, y: 1.92, z: -8.0 },  // Upper Terrace Step
  { x: 7.8, y: 1.48, z: -5.2 },  // First Dry-Stone Watch Pocket (東上石甕)
  { x: 2.2, y: 1.08, z: -3.0 },  // Mid Courtyard Stepped Ramp
  { x: -1.8, y: 0.72, z: 0.5 },  // Second Dry-Stone Watch Pocket (中庭石甕)
  { x: 3.6, y: 0.28, z: 2.4 },   // Lower Courtyard Stair Landing
  PASS_MERGE_POINT,
];

// Narrow Western Ravine Flank (lane: 1) — much shorter sunken gorge, activates Wave 3, joins near last gate
export const PASS_WEST_PRE_WAYPOINTS: Vec3[] = [
  { x: -10.8, y: 0.96, z: 5.2 }, // Western Ravine Archway (marked visually before W3)
  { x: -5.4, y: 0.56, z: 6.4 },  // Narrow Sunken Gorge Bend
  { x: 1.6, y: 0.24, z: 5.5 },   // Gorge Exit Ramp
  PASS_MERGE_POINT,
];

// Shared final approach into the Tall Cinnabar Gate on the right
export const PASS_POST_WAYPOINTS: Vec3[] = [
  PASS_MERGE_POINT,
  { x: 10.2, y: 0.0, z: 2.6 },
];

export const PASS_SOCKETS: SocketDef[] = [
  // Eastern Front upper scout path & watch pocket sockets
  { id: 0, x: 1.6, y: 1.85, z: -5.8, label: '東關初望台 (東正道)' },
  { id: 1, x: 5.8, y: 1.48, z: -2.1, label: '上甕石台 (東正道)' },
  { id: 2, x: -2.8, y: 1.12, z: -2.6, label: '梅影轉角台 (東正道)' },
  { id: 3, x: 0.6, y: 0.76, z: 2.3, label: '二甕內庭台 (中樞)' },
  // Separate Western Ravine flank response sockets (on north lip so zero occlusion)
  { id: 4, x: -7.8, y: 0.96, z: 2.8, label: '西峽伏兵台 (西峽道)' },
  { id: 5, x: -3.2, y: 0.66, z: 4.1, label: '西崖斷後台 (西峽道)' },
  // Late shared positions near merge & tall cinnabar gate
  { id: 6, x: 4.4, y: 0.36, z: -0.2, label: '合流鎮石台 (合流前)' },
  { id: 7, x: 7.4, y: 0.24, z: 0.2, label: '朱門北衛台 (合流後)' },
  { id: 8, x: 6.4, y: 0.22, z: 5.9, label: '朱門南護台 (合流後)' },
];

export const PASS_WAVES: WaveDef[] = [
  {
    wave: 1,
    previewText: '東階斥候 ×9（西峽第3波開啟）',
    laneBadges: [{ kind: 'east', label: '東階正道' }],
    counterTower: 'arrow',
    counterLabel: '穿雲箭樓速射（勿單靠鳴鐘＋旋刃）',
    clearBonus: 60,
    groups: [
      { role: 'scout', count: 9, interval: 1.0, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 0 },
    ],
  },
  {
    wave: 2,
    previewText: '東階重甲：盾衛 ×3 • 鏡盾 ×1 • 斥候 ×5',
    laneBadges: [{ kind: 'east', label: '東階正道' }],
    counterTower: 'blade',
    counterLabel: '旋刃破甲／落雷（下波西峽啟動！）',
    clearBonus: 75,
    groups: [
      { role: 'shield', count: 3, interval: 1.45, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 0 },
      { role: 'mirror_shield', count: 1, interval: 1.5, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 4.6 },
      { role: 'scout', count: 5, interval: 0.85, delayBefore: 0, hpMult: 1.06, lane: 0, startAt: 6.4 },
    ],
  },
  {
    wave: 3,
    previewText: '西峽開啟：斥候 ×6・霧羽 ×2 ＋ 東階群蟲 ×8',
    laneBadges: [
      { kind: 'west', label: '西峽奇襲啟動' },
      { kind: 'east', label: '東階牽制' },
    ],
    counterTower: 'frost',
    counterLabel: '西峽箭樓＋霜燈緩速',
    clearBonus: 85,
    groups: [
      { role: 'scout', count: 6, interval: 0.95, delayBefore: 0, hpMult: 1.05, lane: 1, startAt: 0 },
      { role: 'swarm', count: 8, interval: 0.42, delayBefore: 0, hpMult: 1.0, lane: 0, startAt: 1.6 },
      { role: 'mist_beast', count: 2, interval: 1.5, delayBefore: 0, hpMult: 1.0, lane: 1, startAt: 6.0 },
    ],
  },
  {
    wave: 4,
    previewText: '雙線混編：鏡盾 ×4 • 盾衛 ×3 • 霧羽 ×2 • 群蟲 ×10',
    laneBadges: [
      { kind: 'east', label: '東階重裝' },
      { kind: 'west', label: '西峽突襲' },
    ],
    counterTower: 'thunder',
    counterLabel: '落雷清群＋旋刃破甲',
    clearBonus: 100,
    groups: [
      { role: 'shield', count: 3, interval: 1.35, delayBefore: 0, hpMult: 1.15, lane: 0, startAt: 0 },
      { role: 'scout', count: 6, interval: 0.72, delayBefore: 0, hpMult: 1.18, lane: 1, startAt: 1.4 },
      { role: 'mirror_shield', count: 2, interval: 1.45, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 4.6 },
      { role: 'mirror_shield', count: 2, interval: 1.45, delayBefore: 0, hpMult: 1.12, lane: 1, startAt: 5.5 },
      { role: 'swarm', count: 10, interval: 0.34, delayBefore: 0, hpMult: 1.12, lane: 0, startAt: 7.6 },
      { role: 'mist_beast', count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.10, lane: 1, startAt: 8.8 },
    ],
  },
  {
    wave: 5,
    previewText: '重盾突進：鏡盾 ×5 • 盾衛 ×4 • 霧羽 ×6',
    laneBadges: [{ kind: 'dual', label: '東階＋西峽強攻' }],
    counterTower: 'frost',
    counterLabel: '霜燈抑衝＋旋刃破甲＋鳴鐘提速',
    clearBonus: 120,
    groups: [
      { role: 'mirror_shield', count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.24, lane: 0, startAt: 0 },
      { role: 'mist_beast', count: 3, interval: 1.35, delayBefore: 0, hpMult: 1.18, lane: 1, startAt: 1.0 },
      { role: 'shield', count: 4, interval: 1.2, delayBefore: 0, hpMult: 1.26, lane: 0, startAt: 4.0 },
      { role: 'mirror_shield', count: 2, interval: 1.35, delayBefore: 0, hpMult: 1.24, lane: 1, startAt: 5.2 },
      { role: 'mist_beast', count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.22, lane: 0, startAt: 8.6 },
      { role: 'swarm', count: 10, interval: 0.32, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 8.8 },
    ],
  },
  {
    wave: 6,
    previewText: '紅羽鎮關者（首領）＋ 西峽霧羽突進',
    laneBadges: [
      { kind: 'east', label: '鎮關首領' },
      { kind: 'west', label: '西峽包抄' },
    ],
    counterTower: 'blade',
    counterLabel: '旋刃破甲・霜燈緩速・破防期集火',
    clearBonus: 0,
    groups: [
      { role: 'shield', count: 2, interval: 1.2, delayBefore: 0, hpMult: 1.28, lane: 0, startAt: 0 },
      { role: 'boss', count: 1, interval: 1.0, delayBefore: 0, hpMult: 0.9, lane: 0, startAt: 2.2 },
      { role: 'mist_beast', count: 3, interval: 1.3, delayBefore: 0, hpMult: 1.22, lane: 1, startAt: 3.6 },
      { role: 'mirror_shield', count: 2, interval: 1.3, delayBefore: 0, hpMult: 1.26, lane: 0, startAt: 5.8 },
      { role: 'scout', count: 6, interval: 0.62, delayBefore: 0, hpMult: 1.32, lane: 1, startAt: 8.2 },
    ],
  },
];

export const STAGE_ORDER: StageId[] = ['snow_bastion', 'mirror_lake', 'plum_pass', ...CAMPAIGN_STAGE_ORDER];

export const STAGES: Record<StageId, StageConfig> = {
  ...CAMPAIGN_STAGES,
  snow_bastion: {
    id: 'snow_bastion',
    title: '雪山燈城',
    subtitle: 'LANTERN BASTION',
    summary: '經典八波單路守城，九座雪嶺築台縱深協防，終局迎戰霜岩巨像首領。',
    tag: '8 波 • 單路 • 霜岩巨像',
    startingGold: STARTING_GOLD,
    maxCoreHp: MAX_CORE_HP,
    sockets: BUILD_SOCKETS,
    waves: WAVES,
    cameraTarget: { x: 0.0, y: 0.35, z: -0.7 },
    cameraOffset: { x: 2.0, y: 22.0, z: 24.4 },
    corePos: PATH_WAYPOINTS[PATH_WAYPOINTS.length - 1],
    bossName: '霜岩巨像',
    openingTip: '戰術建議：首波斥候請優先建造「穿雲箭樓」；旋刃機關屬破甲輔助塔，單靠鳴鐘臺＋旋刃機關無法攔下長隊斥候。',
    readyHint: '開局建議先築「穿雲箭樓」剋制斥候（鳴鐘＋旋刃難獨擋首波）；倒數後敵軍會自動來襲',
    victoryTitle: '風雪凱旋',
    victorySubtitle: 'BASTION DEFENDED',
    victoryDesc: '八波寒潮與霜岩巨像已被徹底擊退，燈城暖火長明不滅！',
    defeatTitle: '燈城失守',
    defeatSubtitle: 'GATE FALLEN',
    defeatDesc: '寒潮衝破了燈城主門。調整箭樓、霜燈、落雷、旋刃與鳴鐘陣型再戰一次！',
  },
  mirror_lake: {
    id: 'mirror_lake',
    title: '鏡湖棧橋',
    subtitle: 'MIRROR LAKE TRESTLE',
    summary: '雙渡口木棧橋分路進逼，於匯心水榭合流！善用六座分路墩台與兩座匯流樞紐，破解五波換路夾擊。',
    tag: '5 波 • 雙路匯流 • 戰術謎題',
    startingGold: 200,
    maxCoreHp: MAX_CORE_HP,
    sockets: LAKE_SOCKETS,
    waves: LAKE_WAVES,
    cameraTarget: { x: -0.4, y: 0.35, z: -0.3 },
    cameraOffset: { x: 1.8, y: 22.8, z: 24.6 },
    corePos: LAKE_POST_WAYPOINTS[LAKE_POST_WAYPOINTS.length - 1],
    openingTip: '戰術建議：首波北路斥候請先配置「穿雲箭樓」；旋刃機關為破甲輔助塔，留待重甲或匯流口搭配輸出塔使用。',
    readyHint: '留意上方來襲路線圖示！開局先於北路築「穿雲箭樓」剋斥候，勿單靠鳴鐘＋旋刃',
    victoryTitle: '鏡湖安瀾',
    victorySubtitle: 'TRESTLE SECURED',
    victoryDesc: '五波雙路奇襲已於水榭前全數瓦解，鏡湖長橋燈火依舊溫柔長明！',
    defeatTitle: '棧橋失守',
    defeatSubtitle: 'HARBOR FALLEN',
    defeatDesc: '敵軍突破了水榭與棧橋防線。試著搭配旋刃破甲、鳴鐘提速與匯流防線再戰！',
  },
  plum_pass: {
    id: 'plum_pass',
    title: '紅梅古關',
    subtitle: 'RED PLUM ANCIENT PASS',
    summary: '北庭長階正道貫穿兩座乾石甕城直通朱漆關門；西側深峽捷徑於第 3 波開啟並於門前合流！九座築台兼顧遠射、側翼伏擊與終末共防。',
    tag: '6 波 • 東階西峽 • 紅羽鎮關者',
    startingGold: 210,
    maxCoreHp: MAX_CORE_HP,
    sockets: PASS_SOCKETS,
    waves: PASS_WAVES,
    cameraTarget: { x: 0.2, y: 0.55, z: -0.9 },
    cameraOffset: { x: 2.1, y: 23.6, z: 25.6 },
    corePos: PASS_POST_WAYPOINTS[PASS_POST_WAYPOINTS.length - 1],
    bossName: '紅羽鎮關者',
    openingTip: '戰術建議：開局先於東階「東關初望台」築「穿雲箭樓」攔截斥候（勿單靠鳴鐘＋旋刃），並預留西峽伏兵台防備第 3 波奇襲。',
    readyHint: '開局先於東階築「穿雲箭樓」剋斥候；西峽伏道（左下琥珀標記）將於第 3 波開啟！',
    victoryTitle: '古關重明',
    victorySubtitle: 'ANCIENT PASS SECURED',
    victoryDesc: '紅羽鎮關者與雙線寒軍皆已敗退，紅梅古關朱門暖燈映照長階安然無恙！',
    defeatTitle: '古關失守',
    defeatSubtitle: 'CRIMSON GATE FALLEN',
    defeatDesc: '敵軍攻破了紅梅古關朱漆大門。試著於東階早段設箭樓、西峽補霜燈與箭樓、門前配旋刃破甲再戰！',
  },
};
