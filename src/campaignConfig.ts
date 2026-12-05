import type { EnemyRole, LaneId, SocketDef, StageConfig, TowerId, Vec3, WaveDef } from './types';

export const CAMPAIGN_STAGE_ORDER = [
  'jade_bamboo', 'iron_forge', 'cloud_temple', 'salt_marsh',
  'sunken_ruins', 'scarlet_city', 'storm_citadel',
] as const;
export type CampaignStageId = typeof CAMPAIGN_STAGE_ORDER[number];

type Point = readonly [x: number, y: number, z: number];
const vec = ([x,y,z]: Point): Vec3 => ({x,y,z});
const lanes = (...routes: Point[][]): {lanes: Vec3[][]} => ({lanes: routes.map(route=>route.map(vec))});
const slots = (p: [number,number,number,string][]): SocketDef[] =>
  p.map(([x,y,z,label],id)=>({x,y,z,label,id}));

/** Height values are traversable deck/ground elevations, shared by visuals and movement. */
export const CAMPAIGN_LAYOUTS: Record<CampaignStageId, {lanes: Vec3[][]}> = {
  jade_bamboo:lanes(
    [[-13,.32,-7],[-8,.40,-7],[-4,.48,-4],[-5,.48,0],[-8,.45,4],[-4,.47,6],[2,.58,4],[6,.72,2],[12,.83,2]]
  ),
  iron_forge:lanes(
    [[-13,.65,5],[-8,.78,5],[-4,.93,2],[-3,1.18,-3],[2,1.38,-4],[7,1.61,-1],[12,1.71,-1]],
    [[-12,.62,-8],[-6,.73,-8],[-1,1.04,-6],[2,1.38,-4],[7,1.61,-1],[12,1.71,-1]]
  ),
  cloud_temple:lanes(
    [[-13,.88,7],[-8,1.12,6],[-6,1.39,1],[-2,1.63,-2],[2,1.67,-2],[7,1.89,1],[12,2.20,1]],
    [[-13,1.10,-7],[-8,1.29,-7],[-4,1.51,-6],[-2,1.63,-2],[2,1.67,-2],[7,1.89,1],[12,2.20,1]]
  ),
  salt_marsh:lanes(
    [[-13,.41,-7],[-8,.46,-7],[-5,.51,-3],[.4,.55,-3],[4,.66,-1],[8,.70,0],[12,.77,0]],
    [[-13,.42,7],[-10,.44,7],[-7,.49,4],[-2,.54,5],[2,.62,3],[5,.67,2],[8,.70,0],[12,.77,0]]
  ),
  sunken_ruins:lanes(
    [[-12,1.5,8],[-12,1.31,4],[-7,1.16,4],[-7,.93,-1],[-2,.76,-3],[2,.67,-3],[5,.60,0],[11,.60,0]],
    [[-12,1.47,-8],[-7,1.30,-8],[-4,1.05,-6],[-2,.76,-3],[2,.67,-3],[5,.60,0],[11,.60,0]]
  ),
  scarlet_city:lanes(
    [[-13,.48,-7],[-9,.52,-7],[-6,.64,-5],[-6,.78,2],[-1,.87,2],[3,1.04,-1],[7,1.26,-1],[12,1.48,-1]],
    [[-13,.49,7],[-8,.63,7],[-3,.75,6],[1,.94,5],[5,1.12,3],[7,1.26,-1],[12,1.48,-1]]
  ),
  storm_citadel:lanes(
    [[-13,.61,-8],[-8,.83,-8],[-5,.96,-5],[-4,1.22,0],[-1,1.38,2],[3,1.53,1],[6,1.89,-3],[11,2.39,-3]],
    [[-13,.69,8],[-9,.85,8],[-7,1.15,4],[-4,1.34,5],[-1,1.38,2],[3,1.53,1],[6,1.89,-3],[11,2.39,-3]]
  ),
};
const SOCKETS: Record<CampaignStageId, SocketDef[]> = {
  jade_bamboo:slots([[-9,.42,-4.5,'青竹外哨'],[-6.58,.48,-1.83,'山徑早防'],[-2.3,.38,-6.5,'北驛石墩'],[-10.7,.35,1,'石階先鋒'],[-3.2,.43,2.1,'回風台'],[-6.4,.38,8.8,'曲徑轉角'],[.4,.53,6.9,'竹影後衛'],[5.3,.65,5.4,'關門南翼'],[8.4,.70,-.4,'古道瞭臺']]),
  iron_forge:slots([[-9,.66,2.7,'南爐外架'],[-6,.82,5.9,'熔鐵棧台'],[-7.8,.66,-5.9,'北礦初哨'],[-.6,1.20,-8.6,'北岩高台'],[-1.1,1.04,0,'爐邊瞭台'],[1.2,1.31,-1.1,'鐵橋中樞'],[3.8,1.36,-6.2,'雙路火口'],[6.1,1.42,2.6,'赤爐守台'],[9.6,1.62,-3.8,'礦門側塔']]),
  cloud_temple:slots([[-9.3,1.04,3.4,'南棧初望'],[-4.7,1.38,4.3,'雲渡索橋'],[-9.4,1.15,-4.65,'北崖聽風'],[-5.4,1.33,-8.1,'北風巖臺'],[-4.8,1.52,-3.45,'兩橋法壇'],[.3,1.46,.75,'懸空法座'],[3.8,1.64,-4.5,'觀星側臺'],[7,1.81,3.75,'道觀前埕'],[9.5,1.91,-1.95,'殿門外衛']]),
  salt_marsh:slots([[-10,.42,-4.7,'北澤望臺'],[-5.07,.42,-6.41,'蘆蕩北座'],[-9.9,.46,4.35,'南澤望臺'],[-5.5,.42,7.35,'木橋南座'],[-3.7,.51,-.65,'蘆間中臺'],[.25,.53,.15,'澤心炮位'],[2.2,.50,-5.75,'水寨北側'],[5.3,.57,4.63,'水閘南側'],[8.85,.61,-2.6,'寨門弩位'],[10.6,.66,2.50,'末段瞭臺']]),
  sunken_ruins:slots([[-9.2,1.23,6.15,'石椁前室'],[-9.2,1.17,1.17,'沉陵橫廊'],[-9.1,1.25,-5.85,'冷燈入口'],[-5.6,1.11,-9.6,'寒石墓廊'],[-4.24,.89,.04,'中殿石柱'],[.6,.67,-5.59,'冥燭臺座'],[1.5,.66,.2,'古陵折返'],[5.8,.64,2.61,'石衛長墩'],[8.25,.62,-2.74,'封陵後座'],[10.1,.60,3.15,'終門外台']]),
  scarlet_city:slots([[-9,.52,-4.34,'北街前樓'],[-3.65,.60,-4.4,'朱雀街口'],[-9.4,.48,4.6,'南巷前樓'],[-5.5,.57,4.45,'南街弩陣'],[-3.2,.70,.25,'鐘樓交叉口'],[0,.85,-1.24,'御街側坊'],[.5,.93,2.9,'紫金巷外'],[5.35,1.06,-3.65,'皇門下臺'],[7.95,1.23,2.1,'內城燈座'],[10,1.35,-4,'皇城末臺']]),
  storm_citadel:slots([[-10.3,.72,-5.32,'雷崖北首'],[-7.65,.88,-3.35,'裂風橋臺'],[-10.6,.79,5.55,'南嶺前鋒'],[-6.39,1.01,7.18,'懸崖南座'],[-1.77,1.24,5.56,'雙峰候風'],[-1.50,1.22,-1.37,'天門中樞'],[2.56,1.62,-2.36,'雷臺懸壁'],[4.05,1.49,3.23,'折谷後臺'],[7.85,1.98,.31,'末城背風'],[8.6,2.05,-5.86,'天門外脊']]),
};

type WaveSpawn = [role: EnemyRole, count: number, startAt: number, lane?: LaneId, interval?: number, hpMult?: number];
type WavePlan = [text: string, counter: TowerId, advice: string, ...groups: WaveSpawn[]];
const waveBook: Record<CampaignStageId, WavePlan[]> = {
  jade_bamboo:[
    ['竹徑疾影斥候','arrow','箭樓沿彎位重複集火',['scout',8,0]],
    ['翠甲先鋒護路','mortar','震山砲可打成隊先鋒，曜陽鏡剋重甲',['vanguard',3,0,0,2.3],['scout',7,2.5]],
    ['地蟬穴伏突襲','arcane','鎮魂符台可揭露潛地伏兵',['burrower',4,0,0,1.9],['swarm',10,4,0,.48],['scout',5,7]],
    ['翠甲夾帶裂孢','thunder','等孢體裂開再以落雷清場',['vanguard',4,0,0,1.92],['splitter',4,2.8],['scout',8,6]],
    ['竹魁重甲破關','solar','曜陽鏡對付竹魁重甲；破防期集中輸出',['vanguard',3,0,0,1.85],['boss',1,3,0,1,.58],['splitter',4,5.9],['swarm',12,10,0,.42]],
  ],
  iron_forge:[
    ['南爐斥候，北礦先鋒','arrow','南北口各有一隊，兩線都留火力',['scout',8,0,0],['vanguard',2,3.1,1,2.3]],
    ['北線厚甲，南線裂孢','mortar','砲彈可同時壓制結隊礦兵',['shield',4,0,1,1.94],['splitter',4,2,0,1.65],['scout',6,7,0]],
    ['爐匠慈醫跟隊','venom','毒傷抑制同隊治療，先削醫兵',['vanguard',5,0,0,1.60],['medic',3,2,0,2.1],['scout',10,4.2,1,.71]],
    ['掘土蝕火，霧羽夾攻','arcane','符台揭露地底伏兵；霜燈留慢火線',['burrower',6,0,0,1.42],['mist_beast',4,1.8,1,1.62],['shield',4,8.2,0,1.5]],
    ['熔鑄巨監，北礦增援','arcane','符台封住首領召群，震山砲同落雷清增援',['shield',3,0,1,1.9],['boss',1,2.3,0,1,.65],['splitter',5,5,1,1.2],['swarm',12,8.8,0,.45]],
  ],
  cloud_temple:[
    ['風棧兩口斥候','arrow','石台同時望住北南木橋',['scout',8,0,0],['scout',6,3.2,1,.82]],
    ['雲翔飛翼出現','wind','御風幡克制空中目標',['glider',6,0,0,1.35],['vanguard',4,2,1,1.55]],
    ['快翼護送引風鼓','wind','御風幡攔飛翼，符台可封住鼓手',['glider',8,0,1,1.03],['war_drum',3,2,1,2.1],['scout',8,3,0,.72]],
    ['兩橋連衝，鼓聲趁勢','frost','霜燈塔將提速隊伍重新拉開',['mist_beast',5,0,0,1.44],['war_drum',4,2,1,2],['vanguard',5,4,1,1.65],['glider',6,9,0,.98]],
    ['孤鶴使遠征','wind','御風幡克首領疾陣，符台可封住鼓風',['glider',6,0,0,1.1],['boss',1,2.8,1,1,.68],['war_drum',4,4.8,1,2.0],['mist_beast',5,8,0,1.2]],
  ],
  salt_marsh:[
    ['北堤斥候，南澤裂孢','thunder','兩路入閘，優先在匯流口續力',['scout',8,0,0,.87],['splitter',3,1.8,1,1.85]],
    ['蘆影伏兵換線','arcane','兩個蘆路口都有潛地伏兵；符台可揭露',['burrower',5,0,1,1.44],['scout',10,1.8,0,.68],['vanguard',2,7,1,2]],
    ['澤心藥師集結','venom','分兩線用毒傷壓低治療',['medic',3,0,0,2.2],['shield',4,.7,0,1.65],['splitter',5,4.4,1,1.24]],
    ['半途飛翼穿澤','wind','外堤配置御風幡；符台揭露地面伏兵',['glider',8,0,0,1.12],['burrower',5,2.5,1,1.45],['swarm',12,6,1,.45]],
    ['泥澤擂鼓突圍','mortar','密集部隊怕砲；毒塔留給醫兵',['war_drum',4,0,1,2.02],['vanguard',6,1.8,1,1.31],['medic',3,6,1,2.16],['mist_beast',5,3.2,0,1.39]],
    ['蘆王抬潮，裂孢再起','arcane','符台封召援；落雷清小怪，首領破綻再集火',['splitter',4,0,0,1.4],['boss',1,3.7,1,1,.73],['medic',3,5,1,2.2],['swarm',14,7,0,.40],['scout',7,12,0,.78]],
  ],
  sunken_ruins:[
    ['石椁裂孢和斥候','thunder','裂孢亡後再分裂，守好轉角',['splitter',5,0,0,1.4],['scout',8,1.8,1,.75]],
    ['冥廊潛地換線','arcane','兩側長廊用符台揭露伏兵',['burrower',6,0,1,1.25],['scout',10,2.4,0,.72],['mirror_shield',2,7.4,1,2.2]],
    ['鏡盾掩護冥醫','venom','毒塔壓治療，破甲塔留對鏡盾',['mirror_shield',5,0,0,1.45],['medic',4,2.2,0,1.78],['splitter',5,5,1,1.2]],
    ['古鼓拉快冷燈伏線','mortar','砲台消滅密集突擊隊',['war_drum',4,0,0,1.9],['vanguard',6,1.6,0,1.20],['burrower',5,3.2,1],['glider',6,8,1,1.1]],
    ['七重石門重甲','solar','曜陽鏡對高血量守衛；御風幡守飛翼',['shield',7,0,1,1.42],['mirror_shield',4,4.5,0,1.8],['glider',6,6,1,.97],['medic',3,7.4,0,2.2]],
    ['鎮陵石衛閉甲','solar','曜陽鏡對付閉甲，石衛露核時再集火',['mirror_shield',4,0,1,1.55],['boss',1,3,0,1,.79],['splitter',6,5,1,1.13],['medic',4,7.5,0,1.9],['swarm',13,10,1,.42]],
  ],
  scarlet_city:[
    ['雙坊巡聲','arrow','先穩住兩條進城路',['scout',9,0,0,.79],['vanguard',4,1.5,1,1.48]],
    ['南巷裂孢，北街鏡盾','thunder','連雷收孢子，旋刃拆鏡甲',['splitter',6,0,1,1.21],['mirror_shield',4,1.7,0,1.56],['scout',8,6,1,.66]],
    ['飛翼隊穿燈陣','wind','兩路用御風幡對空',['glider',8,0,0,1.02],['glider',6,4,1,1.18],['war_drum',3,1.7,1,2.25]],
    ['宮門厚甲醫隊','venom','抑制醫兵治療，再用曜陽鏡攻厚甲',['vanguard',8,0,1,1.21],['medic',4,.9,1,1.95],['shield',6,3.8,0,1.44],['scout',7,10,0,.68]],
    ['北街三層伏擊','arcane','符台揭露潛地，砲塔打成團隊伍',['burrower',7,0,0,1.08],['war_drum',4,3.8,0,1.91],['swarm',13,5,1,.4],['mist_beast',5,9,1,1.13]],
    ['御街飛甲總攻','wind','御風幡攻飛翼，符台可封住鼓同醫',['glider',9,0,1,1.02],['mirror_shield',6,1.4,0,1.35],['medic',4,4.7,0,1.82],['splitter',6,9,1,1.2]],
    ['禁軍督王戰鼓','wind','御風幡剋首領疾陣，符台封住鼓風',['war_drum',4,0,1,1.56],['boss',1,3,0,1,.86],['vanguard',6,2,0,1.28],['glider',9,7,1,1.01],['medic',4,10,0,1.95]],
  ],
  storm_citadel:[
    ['兩道先鋒共進','mortar','近口先速射，砲陣護兩翼中段',['scout',9,0,0,.83],['vanguard',5,1.8,1,1.54]],
    ['雷道破石與裂孢','thunder','落雷捕捉分裂後的小群',['splitter',6,0,0,1.33],['shield',5,2.1,1,1.48],['swarm',11,6,1,.41]],
    ['伏兵與遠翼同闖','arcane','符台揭露潛地，御風幡守空',['burrower',7,0,0,1.18],['glider',8,1.5,1,1.10],['scout',6,8,0,.72]],
    ['風隘擂鼓，醫兵壓陣','venom','用減療抑制補給，勿讓鼓手過中橋',['war_drum',4,0,0,1.88],['vanguard',7,2,0,1.19],['medic',4,1.6,1,2.02],['mist_beast',6,5.2,1,1.27]],
    ['山口裂孢與飛翼','wind','對空同範圍塔交叉封鎖匯流',['glider',10,0,1,.98],['splitter',7,1.4,0,1.15],['burrower',6,7,0,1.12],['scout',8,10,1,.68]],
    ['雙路重盾閉鎖','solar','破甲和曜陽遠射先打厚盾',['mirror_shield',7,0,1,1.35],['shield',8,2,0,1.25],['medic',4,5,1,1.8],['war_drum',4,9,0,1.9]],
    ['雷庭總攻','mortar','砲火壓群；符台揭露、御風幡對空',['swarm',16,0,0,.38],['vanguard',7,.9,1,1.18],['glider',10,5,1,.97],['burrower',7,6.8,0,1.04],['medic',4,9,0,1.92]],
    ['雷獄鎮王擲令','solar','曜陽鏡克雷甲；核心破防時全力集火',['vanguard',5,0,0,1.39],['boss',1,3.2,0,1,.94],['war_drum',4,3,1,1.75],['glider',8,6.4,1,1.08],['medic',4,10.2,0,2],['splitter',7,11.6,1,1.14]],
  ],
};

interface Theme {
  title: string; subtitle: string; summary: string; label: string;
  boss: string; accent: number; ability: 'armor'|'swarm'|'haste'; gold: number; approach: [string,string?];
  hint: string; camera: Vec3;
}
const THEMES: Record<CampaignStageId,Theme> = {
  jade_bamboo:{title:'翠竹古道',subtitle:'JADE BAMBOO TRAIL',summary:'竹海晨霧掩住蛇形石徑。用迴彎築台讓箭樓重複攔截，再守住門前最後一個轉角。',label:'迴彎單線',boss:'翠甲竹魁',accent:0x91da6c,ability:'armor',gold:235,approach:['竹徑'],hint:'開局先守西面兩個迴彎，留鎮魂符台應付後續潛地伏兵。',camera:{x:2.0,y:24.0,z:27.8}},
  iron_forge:{title:'赤爐礦關',subtitle:'CINNABAR FORGE',summary:'爐火映照黑石棧橋；南礦道與北爐棧匯入一條鐵橋。火砲可以同時清理在橋上擠成一線的敵群。',label:'熔爐雙棧',boss:'熔鑄巨監',accent:0xff8c49,ability:'swarm',gold:270,approach:['南礦道','北爐棧'],hint:'北爐先鋒與南道斥候走不同路，首波要留兩線火力。',camera:{x:2.2,y:25.0,z:28.5}},
  cloud_temple:{title:'懸雲道觀',subtitle:'TEMPLE ABOVE CLOUDS',summary:'南北兩條懸棧穿過雲海，上到中央高臺後匯入道觀。飛翼隊逼你在視野好的石座安排對空。',label:'懸空棧橋',boss:'孤鶴引風使',accent:0x9be6ff,ability:'haste',gold:280,approach:['南雲棧','北石橋'],hint:'兩棧皆有飛翼，第二波開始要準備御風幡。',camera:{x:4.0,y:25.6,z:29.4}},
  salt_marsh:{title:'鹽澤水寨',subtitle:'SALTMARSH STOCKADE',summary:'蘆葦淺灘切出南北兩條木道，最後同抵寨門水閘。裝好雙線防禦，比守住一個入口重要。',label:'水閘雙路',boss:'抬潮蘆王',accent:0xc3c477,ability:'swarm',gold:305,approach:['北蘆灘','南木碼頭'],hint:'澤心的炮位能支援兩路。次波的伏兵會由南澤先出。',camera:{x:2.0,y:26.6,z:29.5}},
  sunken_ruins:{title:'幽淵古陵',subtitle:'THE SUNKEN NECROPOLIS',summary:'冷紫冥燈照出層層下沉的石廊。南北分道轉入主殿，狹窄的合流口適合砲擊與連雷。',label:'雙路下沉石廊',boss:'鎮陵石衛',accent:0xb08afa,ability:'armor',gold:310,approach:['南槨廊','北冷燈門'],hint:'兩翼築台都可攔截分裂孢體；第二波再安排照地的日輪塔。',camera:{x:1.4,y:25.2,z:28.2}},
  scarlet_city:{title:'赤燈皇城',subtitle:'SCARLET LANTERN CITY',summary:'飛檐、紅牆與成排朱燈把皇城分成北街及南坊。敵軍沿兩條街道交錯進城，最終逼向內宮。',label:'南北坊巷',boss:'赤旌禁軍督王',accent:0xff5c60,ability:'haste',gold:335,approach:['北市街','南宮坊'],hint:'北早口先造箭樓；第二座守南坊，隨後預留資金添御風幡對空。',camera:{x:2.1,y:26.2,z:29.2}},
  storm_citadel:{title:'雷霆天門',subtitle:'THUNDERGATE CITADEL',summary:'雪暗群崖托起南北兩條折谷棧道。雷前雲台是聯防關鍵，末段坡路則是鎮王露核時的最後射界。',label:'岔谷終戰',boss:'雷獄鎮王',accent:0x879aff,ability:'armor',gold:360,approach:['北雷隘','南雲裂'],hint:'先讓兩路各有輸出，再將砲火、控制及破甲集中在雷台。',camera:{x:3.5,y:27,z:30.2}},
};
const HP_SCALE=[.93,.96,.99,1.01,1.015,1.02,1.04] as const;

function buildStage(id: CampaignStageId, chapter: number): StageConfig {
  const t=THEMES[id];
  const routes=CAMPAIGN_LAYOUTS[id].lanes;
  const end=routes[0][routes[0].length-1];
  const plan=waveBook[id];
  const waves: WaveDef[]=plan.map(([previewText,counterTower,counterLabel,...spawns],wave)=>{
    const badgeLanes=[...new Set(spawns.map(g=>g[3]??0))].sort();
    return {
      wave:wave+1,previewText,counterTower,counterLabel,
      laneBadges:badgeLanes.map(lane=>({kind: routes.length===1?'main':lane===0?'east':'west',label:t.approach[lane]??t.approach[0]})),
      clearBonus:wave===plan.length-1?0:48+chapter*6+wave*9,
      groups:spawns.map(([role,count,startAt,lane=0,interval=.99,hpMult])=>({
        role,count,startAt,lane,interval,delayBefore:0,
        hpMult:hpMult??HP_SCALE[chapter]*(1+Math.min(.16,wave*.026)),
      })),
    };
  });
  return {
    id,title:t.title,subtitle:t.subtitle,summary:t.summary,tag:`${t.label} · ${t.boss}`,startingGold:t.gold,maxCoreHp:20,
    sockets:SOCKETS[id],waves,cameraTarget:{x:.0,y:.87,z:.0},cameraOffset:t.camera,corePos:end,
    bossName:t.boss,bossAbility:t.ability,bossAccent:t.accent,readyHint:t.hint,openingTip:t.hint,
    victoryTitle:`${t.title} · 重明`,victorySubtitle:'BASTION DEFENDED',
    victoryDesc:`${t.boss}已敗，${t.title}嘅燈火再度亮起。`,
    defeatTitle:`${t.title} · 失守`,defeatSubtitle:'GATE FALLEN',
    defeatDesc:`重整築台布局，再返回關口。開局提示：${t.hint}`,
  };
}

export const CAMPAIGN_STAGES = Object.fromEntries(
  CAMPAIGN_STAGE_ORDER.map((id,i)=>[id,buildStage(id,i)])
) as Record<CampaignStageId,StageConfig>;
