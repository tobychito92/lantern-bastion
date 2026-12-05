// Original, compact diorama models. Each articulated piece is batched by material.
// Prefabs share immutable geometry; the simulation animates separate group instances.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { EnemyRole, TowerId } from './types';

type XYZ = [number, number, number];
type Tone = number;
type Tween = 1 | 2 | 3;
type Ability = 'armor' | 'swarm' | 'haste';
const stone = 0x293a40, edge = 0x637477, dark = 0x253039;
const gold = 0xca9750, brass = 0x986037, ink = 0x132024;
const slate = 0x4a5765, wood = 0x674132, pearl = 0xffe2a1;
const solid = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .24, roughness: .69 });
const gleam = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .38, roughness: .45 });
const lumen = new THREE.MeshBasicMaterial({ vertexColors: true });
const prefabs = new Map<string, THREE.Group>();
const color = new THREE.Color();
const pos = new THREE.Vector3(), size = new THREE.Vector3(), rot = new THREE.Quaternion(), euler = new THREE.Euler();
const transform = new THREE.Matrix4();

class Sculpture {
  private batches: THREE.BufferGeometry[][] = [[], [], []];
  constructor(public group: THREE.Group) {}

  private put(geometry: THREE.BufferGeometry, at: XYZ, scale: XYZ, rotation: XYZ, tone: Tone, layer = 0): void {
    const shape = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry !== shape) geometry.dispose();
    const tint = new Float32Array(shape.attributes.position.count * 3);
    color.setHex(tone);
    for (let i = 0; i < tint.length; i += 3) { tint[i] = color.r; tint[i+1] = color.g; tint[i+2] = color.b; }
    shape.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    // No UV-bearing material is used. Normalize all shape layouts before merge.
    shape.deleteAttribute('uv');
    pos.set(...at); size.set(...scale);
    rot.setFromEuler(euler.set(...rotation));
    shape.applyMatrix4(transform.compose(pos, rot, size));
    this.batches[layer].push(shape);
  }
  // A tapered plate has actual chamfered edges rather than a painted border.
  box(at: XYZ, scale: XYZ, tone: Tone, rotation: XYZ = [0,0,0], layer = 0): void {
    const shape = new THREE.Shape();
    shape.moveTo(-.42,-.5); shape.lineTo(.42,-.5); shape.lineTo(.5,-.42); shape.lineTo(.5,.42);
    shape.lineTo(.42,.5); shape.lineTo(-.42,.5); shape.lineTo(-.5,.42); shape.lineTo(-.5,-.42); shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, {depth:.90, bevelEnabled:true, bevelThickness:.05, bevelSize:.043, bevelSegments:1, curveSegments:1});
    g.translate(0,0,-.45);
    this.put(g, at, scale, rotation, tone, layer);
  }
  cyl(at: XYZ, top: number, bottom: number, height: number, tone: Tone, sides = 10, rotation: XYZ = [0,0,0], layer = 0): void {
    this.put(new THREE.CylinderGeometry(top, bottom, height, sides), at, [1,1,1], rotation, tone, layer);
  }
  gem(at: XYZ, scale: XYZ, tone: Tone, rotation: XYZ = [0,0,0], layer = 0): void {
    this.put(new THREE.OctahedronGeometry(1,0), at, scale, rotation, tone, layer);
  }
  egg(at: XYZ, scale: XYZ, tone: Tone, rotation: XYZ = [0,0,0], layer = 0): void {
    this.put(new THREE.SphereGeometry(1,10,7),at,scale,rotation,tone,layer);
  }
  ring(at: XYZ, radius: number, tube: number, tone: Tone, rotation: XYZ = [0,0,0], layer = 1): void {
    this.put(new THREE.TorusGeometry(radius,tube,6,21),at,[1,1,1],rotation,tone,layer);
  }
  line(from: XYZ, to: XYZ, radius: number, tone: Tone, layer = 0): void {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const delta = b.clone().sub(a);
    rot.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.clone().normalize());
    euler.setFromQuaternion(rot);
    this.cyl(a.add(b).multiplyScalar(.5).toArray() as XYZ, radius * .91, radius, delta.length(), tone, 7, [euler.x,euler.y,euler.z],layer);
  }
  finish(): void {
    this.batches.forEach((batch, i) => {
      if (!batch.length) return;
      const mesh = new THREE.Mesh(mergeGeometries(batch), [solid,gleam,lumen][i]);
      mesh.castShadow = i !== 2; mesh.receiveShadow = i !== 2;
      this.group.add(mesh);
      batch.forEach(g => g.dispose());
    });
  }
}

function segment(parent: THREE.Group, name: string, at: XYZ): THREE.Group {
  const g = new THREE.Group();
  g.name = name; g.position.set(...at); parent.add(g); return g;
}
function foot(s: Sculpture, lv: Tween, hue: Tone, kind: TowerId): void {
  const radius = kind === 'mortar' ? .70 : .59;
  s.cyl([0,.08,0],radius*.94,radius*1.12,.16,stone,8,[0,Math.PI/8,0]);
  s.cyl([0,.19,0],radius*.86,radius*.94,.075,edge,8,[0,Math.PI/8,0]);
  s.cyl([0,.25,0],radius*.63,radius*.86,.067,ink,8,[0,Math.PI/8,0]);
  for(let j=0;j<lv;j++){
    const x=(j-(lv-1)*.5)*.134;
    s.gem([x,.17,.62],[.052,.044,.023],hue,[0,0,0],2);
  }
}
function towerDesign(id: TowerId, lv: Tween): THREE.Group | null {
  const colors: Record<string, number> = {mortar:0xff9a52,venom:0x8fef8e,solar:0xffe780,wind:0x88f5fa,arcane:0xc991ff};
  if (!(id in colors)) return null;
  const hue=colors[id], g=new THREE.Group(), s=new Sculpture(g), upgrade=lv-1;
  foot(s,lv,hue,id);
  const height = id==='mortar' ? .52 : id==='venom' ? .74 : 1.04;
  const spin=new Sculpture(segment(g,'CampaignRotor',[0,height,0]));
  if(id==='mortar') {
    s.cyl([0,.36,0],.38,.48,.18,brass,8);
    s.cyl([0,.49,0],.34,.40,.084,shadowOxide(),10,[0,0,0],1);
    for(const x of [-.41,.41]){
      s.box([x,.53,0],[.14,.55,.66],wood,[.63,0,0]);
      s.cyl([x,.60,.02],.13,.13,.092,gold,9,[0,0,Math.PI/2],1);
    }
    const pitch=-.75, muzzle:[number,number,number]=[0,.47,.45];
    spin.line([0,.05,-.39],muzzle,.21+upgrade*.026,dark,1);
    spin.cyl([0,.39,.35],.24+upgrade*.025,.23+upgrade*.025,.15,brass,12,[Math.PI/2+pitch,0,0],1);
    spin.cyl(muzzle,.194+upgrade*.025,.25+upgrade*.025,.11,gold,12,[Math.PI/2+pitch,0,0],1);
    spin.cyl([0,.506,.48],.15,.15,.025,ink,12,[Math.PI/2+pitch,0,0]);
    spin.cyl([0,.515,.49],.092,.092,.032,hue,10,[Math.PI/2+pitch,0,0],2);
    if(lv>1) for(const x of [-.49,.49]){
      s.ring([x,.38,0],.25,.029,gold,[0,Math.PI/2,0]);
      for(let j=0;j<6;j++){
        const a=(j*Math.PI)/3;
        s.line([x,.38,0],[x,.38+.235*Math.sin(a),.235*Math.cos(a)],.025,brass,1);
      }
    }
    if(lv===3)for(const x of [-.33,.33]){
      s.line([x,.35,-.28],[x,.82,-.32],.065,edge);
      s.gem([x,.85,-.32],[.104,.124,.103],hue,[0,0,0],2);
    }
  } else if(id==='venom') {
    s.cyl([0,.42,0],.34,.30,.31,wood,8);
    s.cyl([0,.60,0],.36,.31,.085,brass,12,[0,0,0],1);
    spin.egg([0,.08,0],[.31,.36,.31],0x275937);
    spin.gem([0,.13,.268],[.157,.226,.071],hue,[0,0,.30],2);
    spin.cyl([0,.42,0],.15,.19,.087,brass,9,[0,0,0],1);
    spin.gem([0,.50,0],[.11,.11,.11],0x655a8d);
    for(let i=0;i<3+upgrade*2;i++){
      const a=i*Math.PI*2/(3+upgrade*2);
      const x=Math.sin(a), z=Math.cos(a);
      s.line([x*.275,.31,z*.275],[x*.48,.79,z*.48],.052,wood);
      s.line([x*.48,.79,z*.48],[x*.30,1.11,z*.30],.035,gold,1);
      if(lv>1)s.gem([x*.48,.81,z*.48],[.067,.113,.066],hue,[0,a,0],2);
    }
  } else if(id==='solar') {
    s.cyl([0,.46,0],.26,.37,.36,0xddc091,6);
    s.cyl([0,.69,0],.32,.25,.13,gold,8,[0,0,0],1);
    s.cyl([0,.83,0],.18,.27,.21,0xd69a5a,8);
    spin.cyl([0,.055,0],.32+upgrade*.04,.33+upgrade*.04,.087,gold,15,[Math.PI/2,0,0],1);
    spin.cyl([0,.055,.049],.23+upgrade*.04,.24+upgrade*.04,.027,0xffb74e,15,[Math.PI/2,0,0],1);
    spin.gem([0,.055,.087],[.168,.168,.038],hue,[0,0,0],2);
    for(let j=0;j<8+upgrade*2;j++){
      const a=j*Math.PI*2/(8+upgrade*2), r=.39+upgrade*.047;
      spin.gem([Math.cos(a)*r,.055+Math.sin(a)*r,0],[.086,.045,.043],gold,[0,0,a],1);
    }
    if(lv>1) {
      spin.ring([0,.055,0],.50+upgrade*.027,.019,hue,[0,0,0],2);
      for(const x of [-1,1])s.cyl([x*.41,.43,0],.105,.132,.31,0xe8c288,6);
    }
    if(lv===3)for(const side of [-1,1])s.gem([side*.44,.69,0],[.088,.23,.083],hue,[0,0,side*.18],2);
  } else if(id==='wind') {
    s.cyl([0,.51,0],.129,.29,.53,0x555b58,8);
    s.cyl([0,.80,0],.225,.19,.124,gold,10,[0,0,0],1);
    s.cyl([0,.94,0],.09,.138,.20,wood,8);
    spin.cyl([0,.07,0],.122,.138,.09,gold,9);
    for(let j=0;j<3+upgrade;j++){
      const a=j*Math.PI*2/(3+upgrade), x=Math.sin(a), z=Math.cos(a), r=.45+upgrade*.064;
      spin.line([0,.063,0],[x*r,.042,z*r],.031,gold,1);
      spin.box([x*r*.74,.085,z*r*.74],[.265+upgrade*.022,.15,.09],0x5fb0bc,[0,a+.62,0]);
      spin.gem([x*r,.09,z*r],[.074,.093,.074],hue,[0,a,0],2);
      spin.box([x*r*.68,.088,z*r*.68],[.25+.027*upgrade,.032,.096],0xcdeed8,[0,a+.65,.19]);
    }
    if(lv>1) s.ring([0,.82,0],.39+upgrade*.04,.019,0xa8eddf,[Math.PI/2,0,0],2);
    if(lv===3)for(const x of [-.34,.34])s.line([x,.34,0],[x*.51,.90,0],.045,brass,1);
  } else {
    s.cyl([0,.43,0],.235,.34,.32,0x493a66,6);
    s.cyl([0,.62,0],.30,.245,.105,brass,6,[0,Math.PI/6,0],1);
    for(let j=0;j<3+upgrade;j++){
      const a=j*Math.PI*2/(3+upgrade),x=Math.sin(a),z=Math.cos(a);
      s.line([x*.26,.59,z*.26],[x*.43,.96,z*.43],.041,0x553b70);
      s.line([x*.43,.96,z*.43],[x*.29,1.22,z*.29],.039,gold,1);
      s.gem([x*.29,1.24,z*.29],[.05,.08,.05],hue,[0,0,0],2);
    }
    spin.gem([0,.08,0],[.21+upgrade*.023,.35+upgrade*.038,.21+upgrade*.023],hue,[0,.3,.18],2);
    spin.ring([0,.04,0],.286+upgrade*.04,.022,gold,[Math.PI*.32,0,.47]);
    if(lv>1) spin.ring([0,.04,0],.321+upgrade*.04,.015,hue,[Math.PI*.68,0,-.49],2);
    if(lv===3) spin.ring([0,.04,0],.39,.018,gold,[Math.PI*.48,0,.07]);
  }
  s.finish(); spin.finish();
  return g;
}
function shadowOxide(): Tone { return 0x63403b; }

export function makeCampaignTower(id: TowerId, level: Tween): THREE.Group | null {
  const key=`tower:${id}:${level}`;
  if(!prefabs.has(key)){
    const item=towerDesign(id,level);
    if(!item)return null;
    prefabs.set(key,item);
  }
  return prefabs.get(key)!.clone(true);
}

const hues: Record<string, [Tone,Tone,Tone]> = {
  vanguard:[0x3a545a,0xb7c1a2,0xf6ba64],
  burrower:[0x79574b,0xa18961,0xeaaa5b],
  medic:[0x386a5a,0xcbcaa1,0xa8ffc3],
  glider:[0x44637c,0x91c0cb,0xb0ecfc],
  splitter:[0x654270,0x976fa1,0xf4b3fb],
  war_drum:[0x814441,0xc48855,0xff785d]
};
function enemyDesign(role: EnemyRole): THREE.Group | null {
  const tones=hues[role];
  if(!tones)return null;
  const [main,trim,lit]=tones;
  const g=new THREE.Group();
  const spine = segment(g,'Torso',[0,.48,0]);
  const s=new Sculpture(spine);
  if(role==='burrower') {
    s.egg([0,-.11,-.04],[.30,.28,.53],0x57403a);
    for(let j=0;j<6;j++){
      const z=.34-j*.151, r=.11+.14*Math.sin((j+.4)/6*Math.PI);
      s.gem([0,.08-.03*Math.abs(j-2),z],[r,.181,r*.80],j%2?main:trim,[.37,0,0]);
      for(const d of [-1,1])s.gem([d*(r-.035),.005,z-.024],[.14,.14,.123],main,[.32,0,d*.25]);
    }
    s.gem([0,-.12,.455],[.245,.17,.24],main,[.15,0,0]);
    for(const d of [-1,1]){
      s.gem([d*.16,-.08,.553],[.045,.037,.035],lit,[0,0,0],2);
      s.gem([d*.22,-.24,.43],[.08,.06,.22],trim,[0,d*.1,0]);
    }
  } else if(role==='glider') {
    s.gem([0,.43,.04],[.18,.32,.205],main,[Math.PI*.26,0,0]);
    s.gem([0,.47,.33],[.118,.128,.152],trim,[Math.PI*.3,0,0]);
    s.gem([0,.432,.45],[.037,.041,.099],gold,[0,0,0],1);
    s.gem([0,.35,-.29],[.1,.057,.4],trim,[.19,0,0]);
    for(const side of [-1,1]) {
      const p=segment(spine,side<0?'LeftWing':'RightWing',[side*.09,.42,.01]);
      const wing=new Sculpture(p);
      for(let j=0;j<5;j++){
        wing.box([side*(.155+j*.106),-.007-j*.035,-.035-j*.074],[.14,.045,.41-j*.037],j%2?main:trim,[0,side*.42,side*-.14]);
        wing.line([side*.02,-.013,.10],[side*(.20+j*.098),-.025-j*.017,.12-j*.095],.017,lit,2);
      }
      wing.finish();
    }
    for(const side of [-1,1]){
      s.gem([side*.059,.497,.414],[.022,.019,.021],lit,[0,0,0],2);
    }
    s.ring([0,-.24,0],.29,.016,main,[Math.PI/2,0,0]);
  } else if(role==='splitter') {
    s.egg([0,.16,0],[.35,.27,.33],main);
    s.gem([0,.28,.26],[.127,.259,.113],lit,[0,0,.18],2);
    for(const side of [-1,1]){
      s.gem([side*.27,.35,.03],[.23,.39,.16],trim,[0,0,side*-.42]);
      s.gem([side*.26,.29,-.19],[.17,.32,.14],main,[.2,0,side*-.33]);
      s.gem([side*.23,.30,.186],[.087,.255,.068],lit,[0,0,side*-.35],2);
      s.line([side*.14,.15,.01],[side*.42,-.205,.26],.053,dark);
      s.gem([side*.43,-.23,.32],[.115,.069,.159],trim);
    }
    s.gem([0,.44,-.08],[.11,.27,.13],main,[.22,0,.07]);
  } else {
    const helm=role==='vanguard', drum=role==='war_drum';
    s.cyl([0,.17,0],helm?.27:.22,.27,.38,main,8);
    s.box([0,.36,.038],[helm?.49:.40,.31,.28],main);
    s.line([-.186,.298,.202],[.189,.111,.19],.047,trim);
    s.gem([0,.125,.175],[.072,.055,.044],gold,[0,0,0],1);
    if(helm){
      for(const d of [-1,1]){
        s.box([d*.268,.382,.015],[.22,.176,.29],trim,[0,0,-d*.21]);
        s.box([d*.155,.099,.119],[.20,.30,.083],0x516a64,[.12,0,d*.18]);
      }
    }else{
      s.box([0,.15,-.165],[.38,.54,.061],drum?0x634248:0x527a67,[.18,0,0]);
    }
    const head = new Sculpture(segment(spine,'HeadPivot',[0,.63,0]));
    head.egg([0,0,0],[.15,.151,.134],helm?0x414f54:0xb29b7f);
    if(role==='medic'){
      head.cyl([0,.082,0],.135,.29,.106,trim,10);
      head.cyl([0,.149,0],.075,.13,.093,main,8);
      head.ring([0,.032,0],.26,.011,gold,[Math.PI/2,0,0]);
      head.gem([0,-.045,.12],[.097,.075,.036],pearl);
    }else if(helm){
      head.cyl([0,.102,0],.105,.171,.121,main,7);
      head.box([0,-.019,.133],[.232,.089,.061],trim);
      head.gem([0,.017,.159],[.108,.027,.035],lit,[0,0,0],2);
      head.gem([0,.206,-.017],[.054,.13,.076],0xad463d,[.17,0,0]);
    }else{
      head.box([0,.045,.07],[.28,.054,.192],main,[.06,0,0]);
      head.gem([0,.171,-.047],[.09,.105,.135],lit,[.15,0,0],2);
    }
    head.finish();
    for(const d of [-1,1]){
      const leg=new Sculpture(segment(g,d<0?'LeftLeg':'RightLeg',[d*.125,.43,0]));
      leg.cyl([0,-.165,0],.099,.078,.29,drum?dark:main,7);
      leg.box([0,-.345,.041],[.16,.117,.226],trim,[.07,0,0]);
      if(helm)leg.box([0,-.16,.055],[.16,.182,.073],trim,[.13,0,0]);
      leg.finish();
      const arm=new Sculpture(segment(spine,d<0?'LeftArm':'RightArm',[d*.263,.359,0]));
      arm.cyl([d*.02,-.14,.013],.095,.064,.293,main,7,[0,0,d*.12]);
      arm.egg([d*.037,-.287,.048],[.072,.068,.066],trim);
      if(helm&&d>0){
        arm.line([.038,-.51,.096],[.038,.43,.096],.033,wood);
        arm.gem([.038,.49,.094],[.077,.155,.035],trim,[0,0,0],1);
      }else if(role==='medic'&&d>0){
        arm.line([.06,-.47,.07],[.06,.41,.07],.031,wood);
        arm.ring([.06,.47,.07],.11,.022,trim);
        arm.gem([.06,.46,.072],[.058,.088,.05],lit,[0,0,0],2);
      }else if(drum){
        arm.line([d*.037,-.287,.048],[d*.012,-.25,.25],.023,trim);
      }
      arm.finish();
    }
    if(drum){
      s.cyl([0,.20,.283],.244,.249,.142,0x9e4e33,12,[Math.PI/2,0,0]);
      s.cyl([0,.20,.359],.232,.249,.065,trim,12,[Math.PI/2,0,0]);
      s.ring([0,.20,.400],.206,.028,lit,[0,0,0],2);
      s.gem([0,.21,.407],[.093,.084,.027],0x8e4c48,[0,0,0],1);
    }else if(role==='medic'){
      s.box([0,.147,-.241],[.25,.297,.195],0x8b754d);
      s.gem([0,.18,.167],[.046,.066,.035],lit,[0,0,0],2);
    }else{
      s.gem([0,.335,.187],[.185,.174,.073],trim,[.16,0,0],1);
      s.gem([0,.322,.238],[.061,.099,.026],lit,[0,0,0],2);
    }
  }
  s.finish(); return g;
}

export function makeCampaignEnemy(role: EnemyRole): THREE.Group | null {
  const key=`enemy:${role}`;
  if(!prefabs.has(key)){
    const item=enemyDesign(role);
    if(!item)return null;
    prefabs.set(key,item);
  }
  return prefabs.get(key)!.clone(true);
}

function bossDesign(ability: Ability, lit: Tone): THREE.Group {
  const g=new THREE.Group();
  const armor=ability==='armor', brood=ability==='swarm';
  const main=armor?0x544949:brood?0x403a5d:0x4b5a6f;
  const trim=armor?0xb18252:brood?0xa77585:0xb09970;
  const torso=segment(g,'Torso',[0,.72,0]), s=new Sculpture(torso);
  s.cyl([0,.37,0],armor?.48:.34,armor?.39:.29,.64,main,8);
  s.box([0,.75,-.031],[armor?.94:.70,.54,brood?.55:.51],main,[.05,0,0]);
  s.cyl([0,.24,0],.39,.42,.091,trim,9,[0,0,0],1);
  s.gem([0,.74,.284],[armor?.37:.28,.29,.122],trim,[.14,0,0],1);
  s.gem([0,.75,.39],[.136,.168,.072],lit,[0,0,0],2);
  for(const d of [-1,1]){
    s.box([d*.22,.126,.181],[.28,.49,.14],main,[.11,0,d*.24]);
    s.gem([d*.23,.19,.231],[.11,.25,.078],trim,[.06,0,d*.15]);
    s.box([d*.45,.83,0],[armor?.43:.31,.25,.44],trim,[0,0,d*.23],1);
    if(armor){
      s.gem([d*.56,1.06,.03],[.22,.32,.23],main,[.24,0,d*.20]);
      s.gem([d*.61,1.20,.05],[.08,.16,.07],lit,[.10,0,d*.16],2);
    }else if(brood){
      for(let i=0;i<3;i++){
        const y=.89+i*.263, x=d*(.53+i*.10);
        s.gem([x,y,-.29-i*.08],[.137,.46,.15],i%2?main:trim,[.23,0,d*.55]);
        s.gem([x+d*.093,y+.18,-.27-i*.08],[.051,.187,.055],lit,[.23,0,d*.55],2);
      }
    }else {
      s.box([d*.38,.76,-.23],[.13,.76,.084],0x425070,[.32,0,d*.33]);
      s.gem([d*.58,1.02,-.19],[.20,.22,.11],trim,[.23,0,d*.31]);
    }
    const l=new Sculpture(segment(g,d<0?'LeftLeg':'RightLeg',[d*.217,.67,0]));
    l.cyl([0,-.235,0],.187,.13,.45,main,8);
    l.box([0,-.54,.109],[.26,.20,.38],trim,[.12,0,0]);
    l.gem([0,-.264,.109],[.131,.19,.10],trim,[.06,0,0],1);
    l.finish();
    const a=new Sculpture(segment(torso,d<0?'LeftArm':'RightArm',[d*.466,.777,0]));
    a.cyl([d*.025,-.225,.016],.148,.112,.38,main,8,[0,0,d*.102]);
    a.box([d*.043,-.322,.082],[.209,.216,.188],trim,[.09,0,0],1);
    a.egg([d*.045,-.449,.045],[.122,.104,.123],main);
    a.finish();
  }
  const helmet=new Sculpture(segment(torso,'HeadPivot',[0,1.10,0]));
  helmet.cyl([0,.08,0],.155,.246,.268,main,8);
  helmet.gem([0,.04,.191],[.204,.173,.12],trim,[0,0,0],1);
  for(const d of [-1,1])helmet.gem([d*.086,.111,.293],[.049,.027,.012],lit,[0,0,d*.25],2);
  helmet.finish();
  const crown=new Sculpture(segment(torso,'PlumePivot',[0,1.31,0]));
  if(armor) {
    crown.cyl([0,.04,0],.169,.229,.10,trim,8,[0,0,0],1);
    for(const d of [-1,1]){
      crown.gem([d*.201,.134,-.03],[.071,.26,.082],trim,[.23,0,d*-.30],1);
    }
  }else if(brood){
    crown.gem([0,.16,.01],[.135,.35,.11],lit,[.17,0,0],2);
    crown.gem([0,.12,-.17],[.115,.245,.15],main,[.13,0,0]);
  }else{
    for(const d of [-1,1])crown.gem([d*.113,.256,-.11],[.082,.57,.081],main,[.44,0,d*-.26]);
    crown.gem([0,.354,-.04],[.064,.405,.059],lit,[.45,0,.07],2);
  }
  crown.finish();
  const weapon=new Sculpture(segment(torso,'WeaponPivot',[.47,.39,.072]));
  if(armor){
    weapon.line([.066,-.31,.018],[.088,.50,.025],.057,wood);
    weapon.gem([.073,.55,.03],[.27,.197,.21],trim,[.08,0,.13],1);
    weapon.gem([.073,.67,.03],[.158,.085,.134],lit,[0,0,0],2);
  }else if(brood){
    weapon.line([.111,-.33,.01],[.102,.61,.01],.037,trim,1);
    weapon.ring([.102,.66,.02],.195,.035,trim,[.13,0,.05]);
    weapon.gem([.102,.66,.041],[.084,.132,.077],lit,[0,.12,0],2);
  }else{
    weapon.line([.112,-.48,.05],[.112,.65,.05],.037,wood);
    weapon.gem([.11,.75,.05],[.177,.285,.052],trim,[0,0,-.22],1);
    weapon.gem([.156,.773,.076],[.071,.171,.013],lit,[0,0,-.19],2);
  }
  weapon.finish(); s.finish(); return g;
}

export function makeCampaignBoss(ability: Ability, accent?: number): THREE.Group {
  const lit=accent??({armor:0xffad65,swarm:0xe997eb,haste:0x9bd6ff}[ability]);
  const key=`boss:${ability}:${lit}`;
  if(!prefabs.has(key))prefabs.set(key,bossDesign(ability,lit));
  return prefabs.get(key)!.clone(true);
}
