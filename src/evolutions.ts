import type { TowerId, TowerTierSpec } from './types';

export type EvolutionId = 'siege' | 'volley' | 'icebind' | 'brittle' |
  'forked' | 'stormlock' | 'shred' | 'whirl' | 'fortissimo' | 'resonant' |
  'heavyShell' | 'clusterShell' | 'plague' | 'caustic' | 'sunLance' | 'quickSun' |
  'tempest' | 'gale' | 'binding' | 'exorcism';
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

  forked: { id:'forked', tower:'thunder', zh:'八方走雷', en:'Forked Storm', cost:110, color:0xb5a5ff,
    tipZh:'最多跳擊 8 敵；雷弧跳得較遠，麻痺較短。', tipEn:'Chains to 8 enemies farther apart, with a shorter stun.',
    stats:{chainCount:8,chainRadius:4.8,stunDuration:.16,damage:79} },
  stormlock: { id:'stormlock', tower:'thunder', zh:'鎖雷陣', en:'Stormlock', cost:110, color:0x82e8ff,
    tipZh:'集中最多 3 敵，每擊定身 0.52 秒；對主力敵團更穩。', tipEn:'Hits up to 3 targets with a .52s stun.',
    stats:{chainCount:3,damage:102,stunDuration:.52,chainFalloff:.94} },
  shred: { id:'shred', tower:'blade', zh:'重刃卸甲', en:'Armor Shredder', cost:100, color:0xff8262,
    tipZh:'卸甲 +50% 易傷，維持 4.4 秒；範圍稍細。', tipEn:'50% vulnerability for 4.4s, in a smaller area.',
    stats:{armorBreak:.50,armorBreakDuration:4.4,range:3.7} },
  whirl: { id:'whirl', tower:'blade', zh:'飛輪清陣', en:'Whirlwind Blades', cost:100, color:0xffbf70,
    tipZh:'加寬同加快旋斬，破甲較弱，適合攔截大群。', tipEn:'Faster, wider slashes with weaker armor break.',
    stats:{armorBreak:.29,range:4.6,cooldown:.52,damage:40} },
  fortissimo: { id:'fortissimo', tower:'bell', zh:'洪鐘急鼓', en:'Rallying Chime', cost:100, color:0xffbe58,
    tipZh:'近處鄰塔攻速 +23%，鐘與鐘、烽火唔疊加。', tipEn:'23% faster attacks nearby. Does not stack with chimes or the beacon.',
    stats:{range:5.4,buffRatePct:.23,buffDuration:3.8,cooldown:4.3} },
  resonant: { id:'resonant', tower:'bell', zh:'遠聲長鳴', en:'Far-Reaching Chime', cost:100, color:0xffdfa4,
    tipZh:'更大範圍內維持 +16% 攻速，聯結兩邊防線。', tipEn:'Sustains +16% attack speed across a wider radius.',
    stats:{range:7.3,buffRatePct:.16,buffDuration:4.8,cooldown:4.6} },
  heavyShell: { id:'heavyShell', tower:'mortar', zh:'單心爆彈', en:'Heavy Shell', cost:115, color:0xff9258,
    tipZh:'更遠射程同更重爆心傷害，爆圈縮細。', tipEn:'Longer range and heavier impact in a tighter blast.',
    stats:{range:10.2,splashRadius:1.85,damage:191,cooldown:1.77} },
  clusterShell: { id:'clusterShell', tower:'mortar', zh:'碎雷大砲', en:'Broad Bombard', cost:115, color:0xffc36b,
    tipZh:'大爆圈覆蓋群敵，爆心傷害及射程較低。', tipEn:'A much wider blast with lower impact damage and shorter range.',
    stats:{range:8.9,splashRadius:3.05,damage:131,cooldown:1.56} },
  plague: { id:'plague', tower:'venom', zh:'廣瘴毒霧', en:'Plague Mist', cost:100, color:0xbbf881,
    tipZh:'毒霧覆蓋更廣，削弱更多敵人嘅治療。', tipEn:'Larger toxic clouds spread healing reduction farther.',
    stats:{splashRadius:2.65,poisonDps:38,poisonSeconds:4.3} },
  caustic: { id:'caustic', tower:'venom', zh:'蝕骨濃毒', en:'Caustic Venom', cost:100, color:0x66e389,
    tipZh:'濃毒每秒 61 傷害，範圍較細。', tipEn:'61 poison damage per second in a tighter area.',
    stats:{splashRadius:1.45,poisonDps:61,poisonSeconds:4.1,damage:43} },
  sunLance: { id:'sunLance', tower:'solar', zh:'日矛穿陣', en:'Sun Lance', cost:120, color:0xffe28e,
    tipZh:'射得更遠，對首領／飛行／重甲威力更強，照射較慢。', tipEn:'Longer range and stronger vs elites, at a slower rate.',
    stats:{range:10.4,cooldown:1.05,damage:132,eliteMult:1.63} },
  quickSun: { id:'quickSun', tower:'solar', zh:'曉光疾射', en:'Dawn Ray', cost:120, color:0xffa651,
    tipZh:'快速連射清前排，每束威力較弱。', tipEn:'Very fast beams sweep the front line; lower power per ray.',
    stats:{range:8.8,cooldown:.59,damage:100,eliteMult:1.28} },
  tempest: { id:'tempest', tower:'wind', zh:'斷潮暴風', en:'Tempest', cost:105, color:0xb9f4fb,
    tipZh:'強風推得更遠、減速更重，集中最多 4 個敵人。', tipEn:'Shoves enemies farther and slows them harder, up to 4 targets.',
    stats:{knockback:2.45,slowPct:.38,slowDuration:1.35,targetLimit:4} },
  gale: { id:'gale', tower:'wind', zh:'八面掃風', en:'Eightfold Gale', cost:105, color:0x76d8f0,
    tipZh:'更大範圍打最多 9 敵，每下推力較弱。', tipEn:'Hits up to 9 enemies in a larger area, with a gentler shove.',
    stats:{range:6.35,knockback:1.30,targetLimit:9,damage:64} },
  binding: { id:'binding', tower:'arcane', zh:'長印禁咒', en:'Binding Sigil', cost:115, color:0xdab9ff,
    tipZh:'遠距封技 4.6 秒，單下傷害較低。', tipEn:'Silences for 4.6s at longer range, with lighter damage.',
    stats:{range:8.2,damage:83,silenceSeconds:4.6} },
  exorcism: { id:'exorcism', tower:'arcane', zh:'鎮邪重符', en:'Exorcist Seal', cost:115, color:0xeea7fb,
    tipZh:'更快重擊潛行同前排，封技時間較短。', tipEn:'Faster, harder strikes with a shorter silence.',
    stats:{range:6.9,damage:124,cooldown:.82,silenceSeconds:2.25} },
};
export const evolutionChoices = (tower: TowerId): TowerEvolution[] =>
  Object.values(EVOLUTIONS).filter(evolution => evolution.tower === tower);
