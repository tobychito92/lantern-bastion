const { test }=require('node:test');
const assert=require('node:assert/strict');
const {buildSync}=require('esbuild');
const code=buildSync({stdin:{contents:"export * from './src/combatRules';",resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text;
const moduleBox={exports:{}};
new Function('module','exports','require',code)(moduleBox,moduleBox.exports,require);
const {compareTargets, nextBattleSpeed, earlyWaveGold, bellSurcharge, assessStars, readStageStars, storeStageStars}=moduleBox.exports;

test('four priorities pick distinct targets; front uses distance along unequal lanes',()=>{
  const units=[
    {id:1,lane:1,progress:.5,routeLength:8,hp:50,speed:1,shield:false},
    {id:2,lane:0,progress:.8,routeLength:40,hp:80,speed:1,shield:false},
    {id:3,lane:0,progress:.52,routeLength:40,hp:60,speed:4,shield:false},
    {id:4,lane:1,progress:.1,routeLength:8,hp:65,speed:.7,shield:true},
  ];
  assert.deepEqual(['front','health','fast','shield'].map(m=>units.slice().sort((a,b)=>compareTargets(a,b,m))[0].id),[1,2,3,4]);
  assert.equal(compareTargets({...units[0],id:9},units[0],'front'),8);
});

test('speeds wrap, early-call pay decays, and repeat Bell cost is capped',()=>{
  assert.deepEqual([1,2,3].map(nextBattleSpeed),[2,3,1]);
  assert.deepEqual([14,9,5.9,0,-1,Infinity].map(earlyWaveGold),[21,13,8,0,0,0]);
  assert.deepEqual([0,1,2,3,99].map(bellSurcharge),[0,20,40,60,60]);
});

test('exact star thresholds support stage HP and local-only existing progress',()=>{
  assert.deepEqual([20,19,12,11,1,0].map(hp=>assessStars(hp,20)),[3,2,2,1,1,0]);
  assert.equal(assessStars(30,30),3);
  const old=global.localStorage;
  const records=new Map([['lantern_bastion_completed_stages','legacy']]);
  global.localStorage={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
  try {
    assert.deepEqual(readStageStars(),{});
    storeStageStars({mirror_lake:3,plum_pass:2,storm_citadel:0});
    assert.deepEqual(readStageStars(),{mirror_lake:3,plum_pass:2});
    assert.equal(records.get('lantern_bastion_completed_stages'),'legacy');
    records.set('lantern-bastion:campaign-stars-v1','broken');
    assert.deepEqual(readStageStars(),{});
  } finally {global.localStorage=old;}
});
