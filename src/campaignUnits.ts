import { EnemyRole, EnemySpec, TowerId, TowerSpec, TowerTierSpec } from './types';

const tiers = (rows: Array<[string, number, number, number, number, string, Partial<TowerTierSpec>?]>): TowerSpec['tiers'] =>
  rows.map(([name,cost,range,cooldown,damage,desc,options],i) => ({level:(i+1) as 1|2|3,name,cost,range,cooldown,damage,desc,...options})) as TowerSpec['tiers'];
export const EXTRA_TOWER_ORDER = ['mortar','venom','solar','wind','arcane'] as const;
export const EXTRA_TOWERS: Record<typeof EXTRA_TOWER_ORDER[number],TowerSpec> = {
  mortar:{id:'mortar', title:'震山砲',shortRole:'遠程延時爆破',counterTag:'群敵・分裂',accentColor:'#ff9c58',tiers:tiers([
    ['震山陶砲',94,7.8,2.15,64,'砲彈延時落地，炸傷圈內地面敵軍；飛行敵軍只受少量傷害。',{splashRadius:1.75}],
    ['赤爐臼炮',108,8.45,1.98,96,'裝藥升級，爆炸直徑加大，對列隊重甲有效。',{splashRadius:2.05}],
    ['崩嶽巨炮',166,9.35,1.72,142,'厚壁重炮壓制大群敵軍，爆心傷害最高。',{splashRadius:2.35}]
  ])},
  venom:{id:'venom',title:'青瘴罈',shortRole:'持續毒傷・禁療',counterTag:'藥師・重甲',accentColor:'#a9ef72',tiers:tiers([
    ['青瘴草罈',76,5.5,1.36,17,'毒氣蔓延到目標身旁，持續扣血；受毒者獲得嘅治療減少七成。',{splashRadius:1.30,poisonDps:15,poisonSeconds:3.0}],
    ['百草毒鼎',90,6.15,1.24,25,'更大毒霧，持續時間增加；同類中毒刷新而唔疊加。',{splashRadius:1.53,poisonDps:25,poisonSeconds:3.5}],
    ['萬蠱青鼎',140,6.8,1.08,35,'毒氣可覆蓋長隊，強力削弱醫療支援。',{splashRadius:1.75,poisonDps:39,poisonSeconds:3.8}]
  ])},
  solar:{id:'solar',title:'曜陽鏡',shortRole:'長射程光束・破陣',counterTag:'飛行・重甲首領',accentColor:'#ffe5a0',tiers:tiers([
    ['曜陽銅鑑',105,7.5,1.10,54,'自動瞄準飛敵、重甲同首領並加傷；亦可手動切換優先目標。',{eliteMult:1.30}],
    ['流金照魄鏡',120,8.3,.96,76,'凝練光束，對首領護甲陣更有效。',{eliteMult:1.34}],
    ['九日神鏡',172,9.1,.83,108,'遠程高傷，捉緊首領破防時集火。',{eliteMult:1.39}]
  ])},
  wind:{id:'wind',title:'御風幡',shortRole:'短距控場・擊退',counterTag:'飛行・衝鋒',accentColor:'#93f3f2',tiers:tiers([
    ['御風靈幡',75,4.3,2.05,25,'陣風推退近敵，額外傷害飛敵；首領唔會被推退。',{knockback:1.25,slowPct:.17,slowDuration:.8,targetLimit:4}],
    ['破浪旋幡',91,4.9,1.82,38,'一口氣推退更多敵人，緩速更強。',{knockback:1.48,slowPct:.21,slowDuration:1,targetLimit:5}],
    ['迴天飛幡',140,5.45,1.62,59,'烈風打散軍陣；命中雷陣首領可削弱衝鋒。',{knockback:1.70,slowPct:.25,slowDuration:1.15,targetLimit:6}]
  ])},
  arcane:{id:'arcane',title:'鎮魂符台',shortRole:'驅散・揭隱',counterTag:'潛行・戰鼓',accentColor:'#dcb0ff',tiers:tiers([
    ['鎮魂石台',92,5.75,1.20,41,'自動優先打潛行者或戰鼓兵；能揭露敵軍並短暫封住特殊能力。',{silenceSeconds:2.4}],
    ['鎮魂法輪',110,6.25,1.03,63,'揭露時間延長，破除召群首領護咒。',{silenceSeconds:2.8}],
    ['鎮魂天壇',162,7.0,.94,92,'遠程驅散，克制潛行、醫療、戰鼓同召群首領。',{silenceSeconds:3.05}]
  ])},
};
const foe = (role:EnemyRole,name:string,shortTag:string,guideDesc:string,baseHp:number,speed:number,gold:number,coreDamage:number,arrowMult=1,thunderMult=1,bladeMult=1): EnemySpec =>
  ({role,name,shortTag,guideDesc,baseHp,speed,gold,coreDamage,arrowMult,thunderMult,bladeMult});
export const EXTRA_ENEMY_ORDER = ['vanguard','burrower','medic','glider','splitter','war_drum'] as const;
export const EXTRA_ENEMIES: Record<typeof EXTRA_ENEMY_ORDER[number],EnemySpec> = {
  vanguard:foe('vanguard','燼甲先鋒','重甲衝鋒 · 弱點：曜陽鏡','前段逐步加速；重甲可擋箭同斬擊，曜陽光束或旋刃破甲可以對付。',235,1.88,22,3,.57,1.15,.86),
  burrower:foe('burrower','鑽地影猊','間歇潛行 · 弱點：鎮魂符台','消失喺泥面之下，大部分塔暫時無法鎖定；符台可直接揭露，砲擊與毒氣可波及。',94,2.52,15,2),
  medic:foe('medic','回生藥師','近距治療 · 弱點：青瘴罈','定期治療附近受傷同伴；青瘴減少獲得嘅治療，鎮魂可令藥師暫停施法。',112,2.18,17,1),
  glider:foe('glider','飛翎翼民','低空滑翔 · 弱點：御風幡／曜陽鏡','飛過地面砲火同刀陣，使用御風幡擊退，或者聚光同落雷擊落。',116,3.17,17,2,1,1.17,.20),
  splitter:foe('splitter','裂晶甲蟲','倒下分裂 · 弱點：震山砲','被擊破後分成兩隻小型群蟲，範圍攻擊可一次清走；已封咒就唔會分裂。',147,1.95,15,2,.90,1.10,1),
  war_drum:foe('war_drum','踏陣鼓手','軍鼓加速 · 弱點：鎮魂符台','附近敵軍獲得加速，離開範圍效果消失。符台會封住鼓手能力。',145,1.92,22,2),
};
