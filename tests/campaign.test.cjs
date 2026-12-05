const assert=require('node:assert/strict');
const test=require('node:test');
const path=require('node:path');
const {buildSync}=require('esbuild');
const mod={exports:{}};
new Function('module','exports','require',buildSync({
  stdin:{contents:'export * from "./src/config";export * from "./src/campaignConfig";',resolveDir:path.join(__dirname,'..')},
  bundle:true,platform:'node',write:false,
}).outputFiles[0].text)(mod,mod.exports,require);
const {CAMPAIGN_STAGES,CAMPAIGN_STAGE_ORDER,CAMPAIGN_LAYOUTS,STAGES,STAGE_ORDER,TOWERS,TOWER_ORDER,ENEMIES,ENEMY_ORDER}=mod.exports;
test('the campaign is ten stages, ten towers, twelve enemy types and 61 waves',()=>{
  assert.equal(new Set(STAGE_ORDER).size,10);
  assert.equal(new Set(TOWER_ORDER).size,10);
  assert.equal(new Set(ENEMY_ORDER).size,12);
  assert.equal(STAGE_ORDER.reduce((n,id)=>n+STAGES[id].waves.length,0),61);
  for(const tower of Object.values(TOWERS)){
    assert.deepEqual(tower.tiers.map(s=>s.level),[1,2,3]);
    for(const tier of tower.tiers)assert.ok(tier.range>0&&tier.cooldown>0&&tier.cost>0);
  }
  assert.ok(TOWERS.mortar.tiers[0].splashRadius>0);
  assert.ok(TOWERS.venom.tiers[0].poisonDps>0);
  assert.ok(TOWERS.solar.tiers[0].eliteMult>1);
  assert.ok(TOWERS.wind.tiers[0].knockback>0);
  assert.ok(TOWERS.arcane.tiers[0].silenceSeconds>0);
});

test('every new stage has intact sockets, traversable routes, and a named boss finale',()=>{
  assert.deepEqual(CAMPAIGN_STAGE_ORDER.map(id=>CAMPAIGN_STAGES[id].waves.length),[5,5,5,6,6,7,8]);
  const layouts=new Set(), bosses=new Set(),abilities=new Set(),fought=new Set();
  for(const id of CAMPAIGN_STAGE_ORDER){
    const stage=CAMPAIGN_STAGES[id], {lanes}=CAMPAIGN_LAYOUTS[id];
    layouts.add(JSON.stringify(lanes));bosses.add(stage.bossName);abilities.add(stage.bossAbility);
    assert.deepEqual(stage.sockets.map(a=>a.id),stage.sockets.map((_,i)=>i));
    assert.ok(stage.sockets.length>=9);
    for(const route of lanes){
      assert.ok(route.length>=6);
      assert.deepEqual(route.at(-1),stage.corePos);
    }
    for(const [i,wave] of stage.waves.entries()){
      assert.equal(wave.wave,i+1);
      for(const group of wave.groups){
        assert.ok(ENEMIES[group.role]&&lanes[group.lane??0]&&group.count>0&&group.hpMult>0);
        fought.add(group.role);
      }
    }
    assert.equal(stage.waves.at(-1).groups.filter(group=>group.role==='boss').length,1);
  }
  assert.equal(layouts.size,7);assert.equal(bosses.size,7);assert.equal(abilities.size,3);
  for(const id of ENEMY_ORDER.filter(x=>x!=='boss'))assert.ok(fought.has(id),id);
});
