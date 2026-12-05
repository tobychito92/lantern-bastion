import * as THREE from 'three';
import { CAMPAIGN_LAYOUTS } from './campaignConfig';
import { GameAssets, instantiateModel, ModelKey, TextureBundle } from './assets';
import { LaneId, StageConfig } from './types';
import { SocketVisual, StageWorld } from './world';

type StageTheme = 'jade_bamboo'|'iron_forge'|'cloud_temple'|'salt_marsh'|'sunken_ruins'|'scarlet_city'|'storm_citadel';
type Pos = [number,number,number];
interface Theme {
  sky: number; air: number; light:number; soil:number; ridge:number; road:number; edge:number;
  beam:number; roof:number; accent:number; particle:number; ground:number; basin:number; water:number|null;
}
const THEMES: Record<StageTheme,Theme> = {
  jade_bamboo: {sky:0x263c3b,air:0x496558,light:0xffdea9,soil:0x3d5642,ridge:0x35483e,road:0x8b9079,edge:0x617b58,beam:0x54392a,roof:0x223d34,accent:0xb7d98a,particle:0xd5e0a0,ground:.10,basin:.72,water:0x306454},
  iron_forge: {sky:0x251820,air:0x5b3229,light:0xffa965,soil:0x3d333a,ridge:0x292932,road:0x775646,edge:0x5b392c,beam:0x422b25,roof:0x34303a,accent:0xff7835,particle:0xff9850,ground:.25,basin:.95,water:0xd45226},
  cloud_temple: {sky:0x8497ac,air:0x929eb3,light:0xffdab9,soil:0x858590,ridge:0x545971,road:0xbab1a1,edge:0x8d7b69,beam:0x603b40,roof:0x3b4568,accent:0xf6c782,particle:0xf6e7de,ground:.55,basin:1.4,water:null},
  salt_marsh: {sky:0x243d42,air:0x63816d,light:0xf1d198,soil:0x4e6151,ridge:0x445848,road:0x8a7353,edge:0x675941,beam:0x4b3729,roof:0x364c46,accent:0xf9cc7a,particle:0xf7e3a4,ground:.14,basin:.64,water:0x355b5d},
  sunken_ruins: {sky:0x191725,air:0x46395d,light:0xc6b7ff,soil:0x47465a,ridge:0x352e4c,road:0x847d95,edge:0x584b6e,beam:0x646079,roof:0x38354f,accent:0x79dbdc,particle:0xc990f3,ground:.05,basin:.45,water:0x312853},
  scarlet_city: {sky:0x342433,air:0x65454e,light:0xffd1a7,soil:0x62534f,ridge:0x473f50,road:0xac8976,edge:0x77594c,beam:0x7a393e,roof:0x283b48,accent:0xffaf62,particle:0xffc27c,ground:.05,basin:.25,water:null},
  storm_citadel: {sky:0x17213a,air:0x475879,light:0xb4d8ff,soil:0x46566b,ridge:0x304158,road:0x929797,edge:0x66778b,beam:0x574a57,roof:0x243448,accent:0x7ac4ff,particle:0xc5ddff,ground:.32,basin:1.15,water:null},
};

function rng(seed:number) {
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}

export function createCampaignWorld(scene:THREE.Scene, assets:GameAssets, stage:StageConfig):StageWorld {
  const id=stage.id as StageTheme, theme=THEMES[id], layout=CAMPAIGN_LAYOUTS[id];
  const group=new THREE.Group(); group.name='campaign-'+id;
  const rand=rng(Array.from(id).reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0),217));
  scene.background=new THREE.Color(theme.sky);
  scene.fog=new THREE.FogExp2(theme.air,id==='cloud_temple'?.014:.010);
  scene.add(group);
  const ambient=new THREE.HemisphereLight(theme.light,theme.ridge,id==='sunken_ruins'?1.72:2.01);
  const sun=new THREE.DirectionalLight(theme.light,2.1);
  sun.position.set(-14,23,-11); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:19,bottom:-19,near:.5,far:66});
  sun.shadow.normalBias=.03; sun.shadow.bias=-.00017;
  group.add(ambient,sun);
  const corePointLight=new THREE.PointLight(theme.accent,34,9,2);
  corePointLight.position.set(stage.corePos.x,stage.corePos.y+1.8,stage.corePos.z);
  group.add(corePointLight);
  const rim=new THREE.DirectionalLight(theme.accent,.74);rim.position.set(8,12,14);group.add(rim);

  const instancedMeshes:THREE.InstancedMesh[]=[];
  const privateResources=new Set<THREE.BufferGeometry|THREE.Material|THREE.Texture>();
  const nextTex=(source:THREE.Texture,x:number,y:number)=>{const t=source.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(x,y);t.needsUpdate=true;privateResources.add(t);return t;};
  const track=<T extends THREE.Mesh|THREE.Points|THREE.Line>(obj:T):T=>{
    group.add(obj);privateResources.add(obj.geometry);
    if(Array.isArray(obj.material)) obj.material.forEach(m=>privateResources.add(m));
    else privateResources.add(obj.material);
    return obj;
  };
  const box=new THREE.BoxGeometry(1,1,1);
  const rock=new THREE.DodecahedronGeometry(1,0);
  const log=new THREE.CylinderGeometry(.42,.52,1,7);
  const cone=new THREE.ConeGeometry(.65,1,7);
  const drop=new THREE.CylinderGeometry(.46,.63,1,8);
  const leaf=new THREE.BufferGeometry();
  leaf.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0, -.17,.22,.08, 0,.31,.14,
    0,0,0, 0,.31,.14, .17,.22,.08,
    -.17,.22,.08, -.12,.53,.03, 0,.31,.14,
    0,.31,.14, .12,.53,.03, .17,.22,.08,
    -.12,.53,.03, 0,.78,-.09, 0,.31,.14,
    0,.31,.14, 0,.78,-.09, .12,.53,.03
  ],3));leaf.computeVertexNormals();
  const obj=new THREE.Object3D();
  const color=new THREE.Color();
  const batch=new Map<string,{geo:THREE.BufferGeometry;mat:THREE.MeshStandardMaterial;items:Array<{s:Pos;p:Pos;r:Pos;c:number}>}>();
  // Authoring textures shipped by the original game are reused as calibrated PBR finishes.
  // Build a light, neutral albedo from the source to retain the district palette.
  const calibrated=new Map<THREE.Texture,THREE.Texture>();
  function neutralAlbedo(source:THREE.Texture,scaleX:number,scaleY:number){
    const previous=calibrated.get(source);
    const useful=typeof document!=='undefined'&&!previous;
    let master=previous;
    if(useful){
      const img=source.image;
      const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(ctx&&img){
        ctx.drawImage(img,0,0,128,128);
        const patch=ctx.getImageData(0,0,128,128);
        for(let k=0;k<patch.data.length;k+=4){
          const lum=.2126*patch.data[k]+.7152*patch.data[k+1]+.0722*patch.data[k+2];
          const channel=Math.max(135,Math.min(255,128+lum*.79));
          patch.data[k]=patch.data[k+1]=patch.data[k+2]=channel;patch.data[k+3]=255;
        }
        ctx.putImageData(patch,0,0);
        master=new THREE.CanvasTexture(canvas);master.colorSpace=THREE.SRGBColorSpace;
        calibrated.set(source,master);privateResources.add(master);
      }
    }
    return nextTex(master??source,scaleX,scaleY);
  }
  function coatWith(b:TextureBundle,rx:number,ry:number,power:number,roughness:number,metalness=0){
    return new THREE.MeshStandardMaterial({map:neutralAlbedo(b.map,rx,ry),normalMap:nextTex(b.normalMap,rx,ry),
      roughnessMap:nextTex(b.roughnessMap,rx,ry),normalScale:new THREE.Vector2(power,power),roughness,metalness});
  }
  const rockSet=id==='storm_citadel'?assets.cliffTex:assets.passGraniteTex;
  const matWall=coatWith(rockSet,1.45,1.20,.54,.89,.03);
  const matWood=coatWith(assets.darkTimberTex,1.02,1.53,.65,.73,.025);
  const matRoof=coatWith(assets.charcoalTileTex,2.35,2.12,.93,.64,.08);
  const matRoad=coatWith(bridgeTextures(),1.06,1.18,.80,.72,.04);
  function bridgeTextures(){return id==='salt_marsh'||id==='cloud_temple'?assets.darkTimberTex:assets.roadTex;}
  const matMetal=coatWith(assets.cinnabarLacquerTex,1.08,1.08,.34,.44,.28);
  const matGem=new THREE.MeshStandardMaterial({roughness:.31,emissive:theme.accent,emissiveIntensity:id==='iron_forge'?.86:.44});
  const matLeaf=new THREE.MeshStandardMaterial({roughness:.86,side:THREE.DoubleSide});
  function use(shape:'box'|'rock'|'log'|'cone'|'drop'|'leaf',p:Pos,s:Pos,c:number,r:Pos=[0,0,0],surface='wall') {
    const key=shape+surface;
    let b=batch.get(key);
    if(!b){
      const geo={box,rock,log,cone,drop,leaf}[shape], mat=surface==='gem'?matGem:surface==='leaf'?matLeaf:surface==='wood'?matWood:surface==='metal'?matMetal:surface==='roof'?matRoof:surface==='road'?matRoad:matWall;
      b={geo,mat,items:[]};batch.set(key,b);
    }
    b.items.push({p,s,r,c});
  }
  const B=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,yaw=0,surface='wall')=>use('box',[x,y,z],[w,h,d],c,[0,yaw,0],surface);
  const C=(x:number,y:number,z:number,w:number,h:number,d:number,c:number,yaw=0,surface='wall')=>use('log',[x,y,z],[w,h,d],c,[0,yaw,0],surface);
  const R=(x:number,y:number,z:number,w:number,h:number,d:number,c=theme.ridge)=>use('rock',[x,y,z],[w,h,d],c,[rand()*.7,rand()*Math.PI,rand()*.55]);
  const unit=(v:number)=>Math.max(0,Math.min(1,v));
  const curves=layout.lanes.map((path)=>new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(p.x,p.y,p.z)),false,'centripetal'));
  const lengths=curves.map(c=>c.getLength());
  const sampleSets=curves.map(c=>c.getSpacedPoints(100));
  const samples=sampleSets.flat();
  const all=[...samples,...stage.sockets.map(s=>new THREE.Vector3(s.x,s.y,s.z))];
  const boardX=Math.max(14,...all.map(p=>Math.abs(p.x)+2.4));
  const boardZ=Math.max(10.5,...all.map(p=>Math.abs(p.z)+2.4));
  function distanceToPath(x:number,z:number){
    let best=Infinity;
    for(const p of samples)best=Math.min(best,(p.x-x)**2+(p.z-z)**2);
    return Math.sqrt(best);
  }
  function floorY(x:number,z:number) {
    let near=Infinity,y=theme.ground;
    for(const p of samples){
      const d=(p.x-x)**2+(p.z-z)**2;
      if(d<near){near=d;y=p.y;}
    }
    const q=Math.sqrt(near);
    const sx=Math.max(Math.abs(x)/boardX,Math.abs(z)/boardZ);
    const undulate=.23*Math.sin(x*.72+z*.58)*Math.cos(z*.37)+.12*Math.cos(x*.19-z*.51);
    let border=theme.ground-theme.basin*.44+undulate;
    if(id==='cloud_temple')border-=.74;
    if(id==='salt_marsh')border-=.13+Math.max(0,.34*Math.sin(x*.39)*Math.sin(z*.39));
    if(id==='jade_bamboo')border=.12+undulate-.32*Math.exp(-((z-7.7*Math.sin(x*.13)-1.3)**2)/5.8);
    if(id==='iron_forge'){
      const lavaChannel=z-Math.sin(x*.267)*3.7;
      border=.43+undulate*.77-.58*Math.exp(-(lavaChannel**2)/6.9)-.47*Math.exp(-((z+7.3)**2)/3.3);
    }
    if(id==='sunken_ruins')border=.45+undulate*.12-.44*Math.exp(-((x-2.)**2+(z-6.)**2)/21.)-.56*Math.exp(-((x+1.)**2+(z+7.)**2)/14.);
    if(id==='scarlet_city')border=.33+undulate*.14;
    const road=y-.13-(id==='salt_marsh'?.17:0);
    const k=unit((q-1.05)/2.0);
    let base=THREE.MathUtils.lerp(road,border,k*k*(3-2*k))-.27*Math.max(0,(sx-.86)/.14);
    for(const s of stage.sockets){
      const d=Math.hypot(s.x-x,s.z-z);
      if(d<1.63)base=THREE.MathUtils.lerp(base,s.y-.16,unit((1.63-d)/.95));
    }
    return base;
  }

  // Authored heightfield sits beneath the road, with PBR normal detail from
  // existing project assets and a vertex palette for moss/silt/rubble/snow.
  const groundGeo=new THREE.PlaneGeometry(boardX*2,boardZ*2,58,46);
  groundGeo.rotateX(-Math.PI/2);
  const attr=groundGeo.attributes.position;
  const colours=new Float32Array(attr.count*3);
  const groundC=new THREE.Color(theme.soil), edgeC=new THREE.Color(theme.ridge),snowC=new THREE.Color(0x9cabc2);
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=attr.getZ(i),h=floorY(x,z);
    attr.setY(i,h);
    const fleck=unit(.19+.38*Math.sin(x*.39+z*.18)*Math.sin(z*.71)+rand()*.36);
    color.copy(groundC).lerp(edgeC,fleck*.75).multiplyScalar(.88+rand()*.2);
    if(id==='storm_citadel'&&fleck>.43)color.lerp(snowC,fleck*.67);
    colours.set([color.r,color.g,color.b],i*3);
  }
  groundGeo.setAttribute('color',new THREE.BufferAttribute(colours,3));
  if(id==='cloud_temple'&&groundGeo.index){
    const islands=[
      [-12,6.8,2.8],[-11,-7.0,2.45],[-5.5,-6.1,2.02],[-7.7,2.4,2.45],
      [1.0,-1.1,3.30],[7.4,.3,2.80],[11.1,1.2,3.29],[-.7,8.1,2.03],[4.2,-7.4,2.32]
    ];
    const faces:number[]=[];
    for(let i=0;i<groundGeo.index.count;i+=3){
      const a=groundGeo.index.getX(i),b=groundGeo.index.getX(i+1),c=groundGeo.index.getX(i+2);
      const px=(attr.getX(a)+attr.getX(b)+attr.getX(c))/3,pz=(attr.getZ(a)+attr.getZ(b)+attr.getZ(c))/3;
      const wiggle=.19*Math.cos(px*2.2+pz*.92)+.22*Math.sin(pz*2.8);
      if(islands.some(([x,z,r])=>Math.hypot(px-x,(pz-z)*.93)<r+wiggle)||
        stage.sockets.some(target=>Math.hypot(px-target.x,pz-target.z)<.91)){faces.push(a,b,c);}
    }
    groundGeo.setIndex(faces);
    for(const [x,z,r] of islands){
      const y=floorY(x,z);
      use('rock',[x,y-.88,z],[r*.93,1.65,r*.90],theme.ridge,[.14,rand()*6,.19]);
      use('cone',[x,y-2.42,z],[r*1.14,2.41,r*.87],theme.ridge,[Math.PI,rand(),.10]);
    }
  }
  groundGeo.computeVertexNormals();
  const terrainMat=coatWith(id==='storm_citadel'?assets.snowTex:id==='scarlet_city'?assets.passGraniteTex:assets.cliffTex,
    id==='scarlet_city'?6.3:7.3,id==='scarlet_city'?4.7:5.4,.68,.91);
  terrainMat.vertexColors=true;
  const terrain=track(new THREE.Mesh(groundGeo,terrainMat));
  terrain.receiveShadow=true;
  if(id!=='cloud_temple'){
    const cliff=track(new THREE.Mesh(new THREE.BoxGeometry(boardX*2,1.45,boardZ*2),new THREE.MeshStandardMaterial({color:theme.ridge,roughness:.96,map:assets.cliffTex.map})));
    const min=Math.min(...Array.from({length:60},(_,i)=>floorY((i%2?1:-1)*boardX,(i/30-1)*boardZ)));
    cliff.position.y=min-.71;
  }

  let liquid:THREE.Mesh|undefined;
  let liquidMat:THREE.MeshStandardMaterial|undefined;
  let fluidNormal:THREE.Texture|undefined;
  if(theme.water!==null){
    fluidNormal=assets.waterNormalTex.clone();
    fluidNormal.wrapS=fluidNormal.wrapT=THREE.RepeatWrapping;fluidNormal.repeat.set(3.8,2.8);fluidNormal.needsUpdate=true;
    liquidMat=new THREE.MeshStandardMaterial({ color:theme.water, normalMap:fluidNormal,normalScale:new THREE.Vector2(.32,.32),
      roughness:id==='iron_forge'?.57:.32,metalness:id==='iron_forge'?0:.23,
      emissive:id==='iron_forge'?0xff3810:theme.water,emissiveIntensity:id==='iron_forge'?.44:.07,
    });
    liquid=track(new THREE.Mesh(new THREE.PlaneGeometry(boardX*1.97,boardZ*1.97,1,1),liquidMat));
    liquid.rotation.x=-Math.PI/2;
    liquid.position.y=Math.min(...samples.map(p=>p.y))-(id==='salt_marsh'?.35:id==='jade_bamboo'?.41:id==='iron_forge'?.44:.30);
    liquid.receiveShadow=true;
  }

  // Independent ribbons follow the actual curves used by the wave simulation.
  // Shared final path strips are emitted only once; diagonal travel stays on deck.
  const bridgeDeck=id==='salt_marsh'||id==='cloud_temple';
  const laneDecals:Array<THREE.MeshBasicMaterial>=[];

  for(let lane=0;lane<curves.length;lane++){
    const flags=new THREE.MeshBasicMaterial({color:lane?0xf8b465:theme.accent,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide});
    privateResources.add(flags);laneDecals.push(flags);
    const c=curves[lane], count=Math.ceil(lengths[lane]/.56);
    const arrowGeo=new THREE.BufferGeometry();const arrowVerts:number[]=[];
    for(let i=0;i<=count;i++){
      const u=i/count,p=c.getPointAt(u),t=c.getTangentAt(u);
      const yaw=Math.atan2(t.x,t.z), coverage=1.67;
      if(lane===0 || !sampleSets[0].some(q=>q.distanceToSquared(p)<.27*.27)){
        const jitter=.93+rand()*.14, stoneColor=new THREE.Color(theme.road).multiplyScalar(jitter).getHex();
        B(p.x,p.y-.105,p.z,coverage,.19,.68,stoneColor,yaw,'road');
        for(const side of [-1,1]){
          const dx=side*Math.cos(yaw)*.87,dz=-side*Math.sin(yaw)*.87;
          if(i%3===0)B(p.x+dx,p.y+.015,p.z+dz,.10,.11,.72,theme.edge,yaw,bridgeDeck?'wood':'wall');
          if(bridgeDeck&&i%6===0){
            C(p.x+dx,p.y-.43,p.z+dz,.19,1.05,.19,theme.beam,yaw,'wood');
            B(p.x+dx,p.y+.24,p.z+dz,.09,.49,.10,theme.beam,yaw,'wood');
            B(p.x+dx,p.y+.43,p.z+dz,.11,.09,3.19,theme.edge,yaw,'wood');
          }
          if(i%10===2&&side===(lane?1:-1)&&u>.13&&u<.88) lantern(p.x+dx*1.37,p.y,p.z+dz*1.37,false);
        }
      }
      if(i%7===3 && u<.86 && (lane===0 || !sampleSets[0].some(q=>q.distanceToSquared(p)<.44*.44))){
        const h=p.y+.019, tx=t.x,tz=t.z, nx=tz,nz=-tx;
        const v=(a:number,b:number)=>[p.x+tx*a+nx*b,h,p.z+tz*a+nz*b];
        for(const side of [-1,1])arrowVerts.push(...v(.18,0),...v(-.16,.24*side),...v(-.07,.24*side),...v(.18,0),...v(-.07,.24*side),...v(.28,0));
      }
    }
    arrowGeo.setAttribute('position',new THREE.Float32BufferAttribute(arrowVerts,3));
    track(new THREE.Mesh(arrowGeo,flags));
  }

  function lantern(x:number,y:number,z:number,tall:boolean) {
    const h=tall?1.55:.82;
    C(x,y+h*.50,z,.11,h,.11,theme.beam,0,'wood');
    use('drop',[x,y+h,z],[.32,.29,.31],theme.accent,[0,0,0],'gem');
    B(x,y+h+.18,z,.38,.075,.36,theme.roof,0,'metal');
    B(x,y+.06,z,.26,.12,.27,theme.ridge);
  }

  // Framed, tiled and bracketed roofs instead of simple rectangular slabs.
  function eaves(x:number,y:number,z:number,w:number,d:number,yaw:number, c=theme.roof) {
    const sin=Math.sin(yaw),cos=Math.cos(yaw);
    const pos=(u:number,v:number):[number,number]=>[x+u*cos+v*sin,z-u*sin+v*cos];
    const roofHeight=.44+d*.16;
    for(let j=0;j<7;j++){
      const u=-w/2+w*j/6;
      for(const side of [-1,1]){
        const [px,pz]=pos(u,side*d*.27);
        const localH=y+roofHeight*.53+.16*Math.pow(Math.abs(u)/(w*.52),2);
        use('box',[px,localH,pz],[w/6+.04,.154,d*.60],j%2?c:new THREE.Color(c).multiplyScalar(.86).getHex(),[side*-.39,yaw,0],'roof');
      }
    }
    B(x,y+roofHeight,z,w*1.09,.12,.16,theme.edge,yaw,'metal');
    for(const side of [-1,1]){
      const [px,pz]=pos(side*w*.53,0);
      use('cone',[px,y+roofHeight+.13,pz],[.23,.42,.21],theme.accent,[0,yaw,0],'metal');
    }
  }

  function gate(x:number,y:number,z:number,yaw:number,span:number,major:boolean) {
    const ca=Math.cos(yaw),sn=Math.sin(yaw);
    const height=major?2.65:1.86;
    for(const side of [-1,1]){
      const dx=side*span*.43;
      const gx=x+dx*ca,gz=z-dx*sn;
      B(gx,y+.13,gz,.61,.26,.66,theme.edge,yaw);
      C(gx,y+height*.51,gz,.37,height,.37,theme.beam,yaw,'wood');
      B(gx,y+height*.80,gz,.48,.20,.46,theme.edge,yaw,'wood');
      if(major)lantern(gx+side*ca*.59,y,gz-side*sn*.59,true);
    }
    B(x,y+height*.88,z,span*1.04,.18,.42,theme.beam,yaw,'wood');
    B(x,y+height*.78,z,span*.46,.36,.24,theme.edge,yaw,'metal');
    B(x,y+height*.78,z,span*.33,.22,.27,theme.accent,yaw,'gem');
    eaves(x,y+height,z,span*1.37,major?1.76:1.09,yaw);
    if(major){
      const [p,q]=[x+.11*sn,z+.11*ca];eaves(p,y+height+.49,q,span*.98,1.26,yaw);
      for(const d of [-.73,-.36,.36,.73]){
        const bx=x+d*span*.47*ca,bz=z-d*span*.47*sn;
        B(bx,y+height*.95,bz,.16,.21,.82,theme.beam,yaw,'wood');
      }
    }
  }

  for(let i=0;i<curves.length;i++){
    const p=curves[i].getPointAt(0), t=curves[i].getTangentAt(0);
    gate(p.x,p.y-.03,p.z,Math.atan2(t.x,t.z),1.91,false);
  }
  const end=curves[0].getTangentAt(1);
  const goalYaw=Math.atan2(end.x,end.z),goal=stage.corePos;
  gate(goal.x,goal.y-.028,goal.z,goalYaw,3.38,true);
  const focalModel:Partial<Record<StageTheme,ModelKey>>={jade_bamboo:'lake_core_gate',cloud_temple:'lake_pavilion',scarlet_city:'pass_cinnabar_gate',storm_citadel:'lantern_gate'};
  if(focalModel[id]){
    // Preserve artist-authored architecture as focal trim alongside each new topology.
    const focal=instantiateModel(assets,focalModel[id]!,id==='cloud_temple'?1.10:1.21);
    focal.position.set(goal.x+end.x*1.93,goal.y-.04,goal.z+end.z*1.93);
    focal.rotation.y=goalYaw;group.add(focal);
  }
  if(id==='sunken_ruins'||id==='iron_forge'||id==='salt_marsh'){
    for(const side of [-1,1]){
      const x=goal.x+Math.sin(goalYaw)*.44+side*Math.cos(goalYaw)*2.65;
      const z=goal.z+Math.cos(goalYaw)*.44-side*Math.sin(goalYaw)*2.65;
      const y=goal.y;
      if(id==='salt_marsh'){
        for(let i=0;i<7;i++){
          const k=(i-3)*.14;
          B(x+Math.cos(goalYaw)*k,y+.67,z-Math.sin(goalYaw)*k,.12,1.39,.26,theme.beam,goalYaw,'wood');
        }
        for(let i=0;i<8;i++){
          const a=i*Math.PI*.25;
          use('box',[x+Math.cos(goalYaw)*Math.cos(a)*.51,y+.80+Math.sin(a)*.51,z-Math.sin(goalYaw)*Math.cos(a)*.51],
            [.43,.10,.10],theme.edge,[0,goalYaw,a],'wood');
        }
      }else if(id==='sunken_ruins'){
        C(x,y+.81,z,.69,1.78,.67,theme.beam,goalYaw);
        B(x,y+.16,z,1.10,.31,.94,theme.edge,goalYaw);
        B(x,y+1.72,z,.86,.17,.83,theme.edge,goalYaw);
        use('rock',[x,y+2.01,z],[.22,.49,.22],theme.accent,[.10,goalYaw,.12],'gem');
      }else{
        C(x,y+.65,z,.65,1.42,.67,theme.ridge,goalYaw,'metal');
        C(x,y+1.36,z,.85,.32,.86,0xb07f53,goalYaw,'metal');
        use('drop',[x,y+1.53,z],[.38,.27,.38],theme.accent,[0,goalYaw,0],'gem');
      }
    }
  }

  function safe(x:number,z:number,padding=1.65) {
    return distanceToPath(x,z)>padding && stage.sockets.every(s=>Math.hypot(x-s.x,z-s.z)>1.53);
  }

  const minFloor=Math.min(...samples.map(p=>p.y));
  const prop=(cx:number,cz:number,key:StageTheme, density:number)=>{
    if(!safe(cx,cz))return;
    const gy=floorY(cx,cz);
    switch(key){
      case 'jade_bamboo':{
        for(let n=0;n<5;n++){
          const dx=(rand()-.5)*1.07,dz=(rand()-.5)*.89,x=cx+dx,z=cz+dz,y=floorY(x,z),h=1.55+rand()*1.8;
          use('log',[x,y+h*.48,z],[.12,h,.12],n%2?0x6f8c59:0x3e674e,[(rand()-.5)*.20,0,(rand()-.5)*.25],'wood');
          for(let k=1;k<5;k++)C(x,y+k*h/5,z,.142,.046,.142,0x8aa26b);
          for(let k=0;k<5;k++){
            const ry=(k+1)*1.84+n;
            const limb=.20+.04*k, bx=x+limb*Math.sin(ry),bz=z+limb*Math.cos(ry),by=y+h*(.55+k*.085);
            for(let j=0;j<4;j++){
              const a=ry+(j-1.5)*.57;
              use('leaf',[bx+.11*Math.sin(a),by+(j%2)*.08,bz+.11*Math.cos(a)],[.56+rand()*.19,.58+rand()*.42,.74],
                (j+n)%3===0?0x91a96a:(j+n)%2?0x6f9250:0x4a794c,[.91,a,(j-1.5)*.29],'leaf');
            }
          }
        }
        R(cx,gy-.09,cz,.55,.38,.51,0x677963);
        break;
      }
      case 'iron_forge':{
        if(density%4===0){
          const rot=.25*Math.sin(cx);
          for(const d of [-.49,.49]){
            B(cx+d,gy+.53,cz,.16,1.12,.19,theme.beam,rot,'wood');
            B(cx+d,gy+.04,cz,.43,.12,.51,theme.edge,rot);
          }
          B(cx,gy+1.11,cz,1.31,.21,.36,theme.beam,rot,'wood');
          B(cx,gy+.26,cz,.73,.28,.56,0x4b3c3b,rot,'metal');
          B(cx,gy+.43,cz,.61,.073,.49,theme.accent,rot,'gem');
          if(density%8===0)eaves(cx,gy+1.31,cz,1.62,1.09,rot);
        }else{
          for(let n=0;n<3;n++)R(cx+(rand()-.5)*.85,gy+.26+rand()*.19,cz+(rand()-.5)*.86,.28+rand()*.37,.55+rand()*.5,.37,0x46404a);
          use('cone',[cx,gy+.21,cz],[.11,.42,.24],theme.accent,[.19,rand(),.23],'gem');
        }
        break;
      }
      case 'cloud_temple': {
        R(cx,gy-.32,cz,.85,.70,.66);
        use('cone',[cx,gy-.84,cz],[1.06,1.45,.76],theme.ridge,[Math.PI,rand()*6,0]);
        if(density%3===0){
          B(cx,gy+.17,cz,.64,.22,.61,theme.edge);
          C(cx,gy+.55,cz,.34,.75,.37,0x7a788b);
          eaves(cx,gy+.94,cz,.99,.80,.30);
        } else {
          C(cx,gy+.31,cz,.13,.68,.13,theme.beam,0,'wood');
          use('rock',[cx,gy+.78,cz],[.71,.22,.54],0x667d70,[.08,rand(),.09]);
          use('rock',[cx+.16,gy+1.02,cz+.13],[.47,.24,.40],0x717f72,[0,rand(),0]);
        }
        break;
      }
      case 'salt_marsh': {
        if(density%6===0){
          for(const d of [-.23,.24])C(cx+d,gy+.52,cz,.20,1.12,.20,theme.beam,0,'wood');
          B(cx,gy+.57,cz,.83,.17,.21,0x8e7d56,0,'wood');
          B(cx,gy+.77,cz,.75,.17,.21,0x9b8659,0,'wood');
          lantern(cx+.55,gy,cz,false);
        }else for(let j=0;j<6;j++){
          const x=cx+(rand()-.5)*.75,z=cz+(rand()-.5)*.75,h=.43+rand()*.55,y=Math.max(floorY(x,z),minFloor-.43);
          use('log',[x,y+h*.42,z],[.026,h,.029],j%2?0x88945d:0x716f44,[.14,0,.13],'wood');
          use('drop',[x-.07,y+h*.88,z+.06],[.082,.19,.065],0xaa8a56,[.13,0,.13]);
        }
        break;
      }
      case 'sunken_ruins': {
        if(density%3!==0){
          const h=.67+rand()*1.56;
          B(cx,gy+.10,cz,.73,.21,.75,theme.edge);
          C(cx,gy+h*.52+.1,cz,.43,h,.46,0x6c637c);
          B(cx,gy+h+.13,cz,.62,.17,.64,theme.beam);
          if(density%2===0)use('rock',[cx,gy+h+.39,cz],[.14,.36,.15],theme.accent,[.12,rand(),.15],'gem');
        }else{
          for(let j=0;j<4;j++)R(cx+(rand()-.5)*1.11,gy+.1,cz+(rand()-.5)*.96,.13+rand()*.25,.17+rand()*.24,.28);
          for(let j=0;j<3;j++)use('rock',[cx+(.32*j-.31),gy+.37,cz+.13*j],[.13,.46,.15],j%2?0x8c72a2:theme.accent,[.17,j,.29],'gem');
        }
        break;
      }
      case 'scarlet_city':{
        if(density%3===0)gate(cx,gy,cz,Math.PI*.5,1.44,false);
        else{
          for(let k=0;k<4;k++){
            B(cx-.57+k*.38,gy+.29,cz,.39,.56,.36,k%2?0x78595c:0x69535a);
            B(cx-.57+k*.38,gy+.62,cz,.42,.105,.41,theme.edge,0,'metal');
          }
          C(cx,gy+.75,cz+.37,.34,.38,.34,0x864d47,0,'wood');
          lantern(cx+.81,gy,cz,true);
        }
        break;
      }
      case 'storm_citadel': {
        const slate=0x50607b,frost=0x8e9eb6;
        const h=.40+rand()*1.32;
        R(cx,gy+.32*h,cz,.54,h,.62,slate);
        R(cx+.10,gy+.84*h,cz-.05,.39,h*.47,.39,frost);
        if(density%4===0){
          B(cx,gy+.14,cz,1.11,.27,.77,theme.edge);
          B(cx,gy+.59,cz,.52,.89,.49,theme.ridge,0,'metal');
          use('drop',[cx,gy+1.21,cz],[.31,.63,.32],theme.accent,[.2,rand(),.22],'gem');
        } else if(density%3===0) {
          C(cx,gy+.69,cz,.16,1.42,.16,theme.beam,0,'wood');
          for(let k=0;k<3;k++)use('cone',[cx,gy+.71+k*.33,cz],[.78-k*.14,.65,.71-k*.12],k===2?frost:0x405568,[0,k,0]);
        }
        break;
      }
    }
  };

  function scenicHall(x:number,z:number,w:number,d:number,roofY:number,levels:number){
    if(!safe(x,z,2.5))return;
    const y=floorY(x,z);
    B(x,y+.10,z,w*1.17,.25,d*1.25,theme.edge);
    B(x,y+.39,z,w*.92,.35,d*.98,theme.ridge);
    B(x,y+.70+roofY*.32,z,w*.84,roofY*.68,d*.80,theme.beam,0,'wood');
    for(let i=0;i<5;i++){
      const xx=x+(-.38+.19*i)*w;
      C(xx,y+.67+roofY*.32,z+d*.46,.20,roofY*.85,.20,theme.beam,0,'wood');
      if(i%2===1)B(xx,y+.98+roofY*.25,z+d*.435,.20,.45,.055,theme.accent,0,'gem');
    }
    eaves(x,y+.66+roofY,z,w*1.22,d*1.12,0);
    if(levels>1){
      B(x,y+roofY+1.16,z,w*.60,.72,d*.65,theme.beam,0,'wood');
      eaves(x,y+roofY+1.54,z,w*.83,d*.83,0);
    }
    lantern(x-w*.61,y,z+d*.59,true);lantern(x+w*.61,y,z+d*.59,true);
  }
  if(id==='scarlet_city'){
    scenicHall(-8.9,-10.0,3.55,1.65,1.10,2);
    scenicHall(-1.8,-8.7,3.81,2.36,1.59,2);
    scenicHall(6.4,-8.3,4.45,2.42,1.31,2);
    for(const x of [-12,-8,-4,0,4,8,12]){
      const z=-10.20,y=floorY(x,z);
      B(x,y+.64,z,3.92,1.28,.41,0x785353);
      B(x,y+1.34,z,3.98,.18,.67,theme.roof,0,'metal');
      for(const dx of [-1.30,0,1.30])B(x+dx,y+.84,z+.25,.075,.67,.13,0xa8856c);
    }
  }else if(id==='iron_forge'){
    scenicHall(-.1,-9.6,3.16,1.78,1.05,1);
    scenicHall(6.7,5.5,3.16,1.55,1.05,1);
    for(const [x,z] of [[-8.7,-4.3],[-.4,6.0],[5.6,-8.8]]) {
      if(!safe(x,z,2.1))continue;
      const y=floorY(x,z);
      C(x,y+.47,z,.73,1.06,.74,0x53494d);
      C(x,y+1.03,z,.91,.19,.93,0x9b5a46,0,'metal');
      C(x,y+1.14,z,.57,.09,.59,theme.accent,0,'gem');
      C(x+.36,y+1.52,z-.24,.23,1.15,.26,0x48414b,0,'metal');
      C(x+.36,y+2.07,z-.24,.29,.12,.29,0x795046,0,'metal');
    }
  }else if(id==='sunken_ruins'){
    for(const x of [-8,-4,0,4,8,12]){
      const z=-9.8,y=floorY(x,z);
      if(!safe(x,z))continue;
      B(x,y+.32,z,3.16,.61,.71,theme.ridge);
      B(x,y+.78,z,.72,1.32,.95,theme.beam);
      B(x,y+1.46,z,.87,.16,1.09,theme.edge);
      B(x,y+.92,z+.49,.32,.48,.11,theme.accent,0,'gem');
    }
  }else if(id==='storm_citadel'){
    scenicHall(1.8,-8.8,3.12,1.71,1.34,2);
    scenicHall(8.9,5.9,2.71,1.46,1.16,1);
    for(const [x,z] of [[-3.1,-8],[-.4,6.4],[4.7,-6.8]]){
      if(!safe(x,z,2))continue;
      const y=floorY(x,z);
      R(x,y+.38,z,.59,.72,.54,theme.ridge);
      for(const n of [0,1,2])use('rock',[x+(.3*n-.29),y+.86, z+(n%2?.16:-.09)],[.17,.77-n*.12,.19],theme.accent,[.12,n*.56,.24],'gem');
    }
  }else if(id==='salt_marsh'){
    scenicHall(-2.8,-7.4,2.85,1.62,1.30,1);
    scenicHall(7.4,5.7,2.53,1.62,1.07,1);
  }else if(id==='jade_bamboo'){
    scenicHall(3.1,-7.1,2.72,1.39,1.16,1);
  }
  const count=id==='scarlet_city'?23:id==='cloud_temple'?29:51;
  for(let i=0;i<count;i++) {
    const x=(rand()-.5)*boardX*1.85,z=(rand()-.5)*boardZ*1.81;
    prop(x,z,id,i);
  }

  // Perimeter scenery is positioned away from targeting pads and all important lanes.
  for(let n=0;n<30;n++){
    const a=n/30*Math.PI*2;
    if(Math.sin(a)>.62 && id!=='cloud_temple')continue;
    const x=Math.cos(a)*(boardX+.6+rand()*2.2),z=Math.sin(a)*(boardZ+.8+rand()*1.5);
    const h=.75+rand()*1.6;
    if(id==='scarlet_city'&&n%2===0){
      B(x,h*.59,z,1.6,h,1.15,0x6a535b);
      eaves(x,h*1.10,z,1.88,1.41,-a+.20);
    }else if(id==='cloud_temple'){
      const y=minFloor-1.1-rand()*1.2;
      R(x,y-.45,z,1.43+rand()*.91,1.4,1.29,theme.ridge);
      use('cone',[x,y-2.4,z],[2.1,3.8,2.0],theme.ridge,[Math.PI,rand(),.1]);
      for(let k=0;k<3;k++)use('rock',[x+rand()*1.8-.9,y-2.75-k*.36,z+rand()*1.7-.75],[.86+rand()*1.3,.27,.77+rand()*1.1],0x98a0b2,[0,rand(),0]);
    }else if(id==='salt_marsh'){
      if(n%3!==0)R(x,minFloor-.40,z,1.28,.28,.98,0x436557);
    }else if(id==='sunken_ruins'){
      const hill=h*1.31;
      C(x,theme.ground+hill*.45,z,1.7,hill,1.53,theme.ridge);
      R(x,theme.ground+hill,z,1.12,.41,1.01,theme.edge);
    }else{
      R(x,theme.ground+h*.15-.36,z,1.05+rand()*.65,h,.9+rand()*.61);
      if(id==='storm_citadel')R(x+.2,theme.ground+h*.75,z,.89,.39,.60,0x8193a9);
    }
  }

  const sockets:SocketVisual[]=[];
  for(const s of stage.sockets){
    const root=new THREE.Group();root.position.set(s.x,s.y,s.z);group.add(root);
    C(s.x,s.y-.23,s.z,1.52,.47,1.52,theme.edge,0,'metal');
    C(s.x,s.y-.04,s.z,1.24,.22,1.24,theme.ridge,0,'wall');
    const runeMat=new THREE.MeshBasicMaterial({color:0x75e2ed,transparent:true,opacity:.78,side:THREE.DoubleSide});
    const runeRing=new THREE.Mesh(new THREE.RingGeometry(.52,.67,10),runeMat);
    runeRing.rotation.x=-Math.PI/2;runeRing.position.y=.082;root.add(runeRing);
    const hitMesh=new THREE.Mesh(new THREE.CylinderGeometry(.90,.90,1.07,9),new THREE.MeshBasicMaterial({visible:false}));
    hitMesh.position.y=.49;hitMesh.userData.socketId=s.id;root.add(hitMesh);
    for(const owned of [runeRing,hitMesh]){
      privateResources.add(owned.geometry);privateResources.add(owned.material);
    }
    sockets.push({id:s.id,root,hitMesh,runeRing,runeMat,towerGroup:null,deckY:s.y,towerMountY:.079,rangePreviewY:s.y+.088});
  }

  for(const {geo,mat,items} of batch.values()){
    const mesh=track(new THREE.InstancedMesh(geo,mat,items.length));
    instancedMeshes.push(mesh);
    for(let k=0;k<items.length;k++){
      const {s,p,r,c}=items[k];
      obj.position.set(...p);obj.scale.set(...s);obj.rotation.set(...r);obj.updateMatrix();
      mesh.setMatrixAt(k,obj.matrix);mesh.setColorAt(k,color.setHex(c));
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;
  }

  const clouds:THREE.Sprite[]=[];
  if(id==='cloud_temple'){
    const hazeMat=new THREE.SpriteMaterial({map:assets.mistPuffTex, color:0xcbd1ec,opacity:.36,depthWrite:false,transparent:true,fog:false});
    privateResources.add(hazeMat);
    for(let i=0;i<16;i++){
      const sprite=new THREE.Sprite(hazeMat);
      sprite.scale.set(6.2+rand()*7.3,1.3+rand()*1.07,1);
      sprite.position.set((rand()-.5)*31,minFloor-2.80+rand()*.69,(rand()-.5)*25);
      sprite.userData.anchor=sprite.position.x;
      group.add(sprite);clouds.push(sprite);
    }
  }

  const particleCount=id==='scarlet_city'?89:129;
  const pointPos=new Float32Array(particleCount*3), basePos=new Float32Array(pointPos.length);
  for(let i=0;i<particleCount;i++){
    basePos[i*3]=(rand()-.5)*boardX*2.3;
    basePos[i*3+1]=rand()*6;
    basePos[i*3+2]=(rand()-.5)*boardZ*2.2;
  }
  pointPos.set(basePos);
  const particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(pointPos,3));
  const particleMat=new THREE.PointsMaterial({color:theme.particle,size:id==='sunken_ruins'?.091:.056,transparent:true,opacity:id==='cloud_temple'?.29:.66,depthWrite:false});
  const particles=track(new THREE.Points(particleGeo,particleMat));particles.frustumCulled=false;
  let bolt:THREE.Line|undefined;
  if(id==='storm_citadel'){
    const pts:THREE.Vector3[]=[];
    for(let i=0;i<8;i++)pts.push(new THREE.Vector3(-boardX*.83+(rand()-.5)*1.3-i*.29,9-i*1.36,-boardZ*.89+(rand()-.5)*1.18));
    const boltGeo=new THREE.BufferGeometry().setFromPoints(pts);
    bolt=track(new THREE.Line(boltGeo,new THREE.LineBasicMaterial({color:0xa2cfff,transparent:true,opacity:.89})));bolt.visible=false;
  }
  let low=false;
  let lanesActive:LaneId[]=[0];
  function update(_dt:number,t:number){
    if(!low&&fluidNormal)fluidNormal.offset.set(t*.021,t*.016);
    if(liquidMat&&id==='iron_forge')liquidMat.emissiveIntensity=.42+.14*Math.sin(t*1.9);
    const pc=low?Math.floor(particleCount*.25):particleCount;
    for(let i=0;i<pc;i++){
      const j=i*3,u=basePos[j+1];
      pointPos[j]=basePos[j]+Math.sin(t*.58+i*3.17)*.39+t*.04%1;
      pointPos[j+1]=minFloor-.22+(u+t*(id==='iron_forge'?.46:.22))%6;
      pointPos[j+2]=basePos[j+2]+Math.cos(t*.47+i*2.44)*.45;
    }
    particleGeo.attributes.position.needsUpdate=true;
    for(let i=0;i<clouds.length;i++)clouds[i].position.x=clouds[i].userData.anchor+Math.sin(t*.17+i*2.1)*.83;
    if(bolt)bolt.visible=!low&&(t%12.7<.067||(t+11.27)%12.7<.041);
    for(let i=0;i<laneDecals.length;i++)laneDecals[i].opacity=lanesActive.includes(i as LaneId) ?.66+Math.sin(t*2.7)*.11:.27;
    for(const socket of sockets)socket.runeMat.opacity=.75+(low?0:Math.sin(t*2.1+socket.id)*.12);
  }

  return {
    group,sockets,socketHitMeshes:sockets.map(s=>s.hitMesh),corePointLight,
    update,
    setLowFx(enabled) {
      low=enabled;sun.castShadow=!enabled;
      particleGeo.setDrawRange(0,enabled?Math.floor(particleCount*.25):particleCount);
    },
    setActiveLanes(ids){lanesActive=ids;},
    getPathLength(lane){return lengths[lane]??lengths[0];},
    samplePath(t,lane,outPos,outTan){
      const curve=curves[lane]??curves[0];curve.getPointAt(unit(t),outPos);curve.getTangentAt(unit(t),outTan);
    },
    getSocketBaseY(socketId){return sockets[socketId]?.deckY??0;},
    dispose(){
      scene.remove(group);
      for(const mesh of instancedMeshes)mesh.dispose();
      for(const resource of privateResources)resource.dispose();
      sun.shadow.map?.dispose();
      fluidNormal?.dispose();
      scene.background=new THREE.Color(0x0e172b);
      scene.fog=null;
    },
  };
}
