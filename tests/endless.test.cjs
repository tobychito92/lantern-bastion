const test = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const compiled = buildSync({stdin:{contents:"export * from './src/endless'; export * from './src/evolutions';",resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text;
const output = {exports:{}};
new Function('module','exports','require',compiled)(output,output.exports,require);
const {makeEndlessWave,evolutionChoices,EVOLUTIONS,readEndlessBest,storeEndlessBest} = output.exports;

test('Endless Snow scales safely and includes a single boss every fifth wave', () => {
  const spec = w => w.groups.reduce((sum,g)=>sum+g.count*g.hpMult,0);
  assert.ok(spec(makeEndlessWave(15)) > spec(makeEndlessWave(0))*1.5);
  for (let i=0; i<500; i++) {
    const wave = makeEndlessWave(i);
    assert.equal(wave.wave, i+1);
    assert.ok(wave.previewText && wave.previewEn);
    assert.equal(wave.groups.reduce((sum,g)=>sum+(g.role==='boss'?g.count:0),0),(i+1)%5===0?1:0);
    assert.ok(wave.groups.reduce((sum,g)=>sum+g.count,0)<=57);
    assert.ok(wave.groups.every(g=>g.hpMult<=4.2 && g.interval>=.34 && g.lane===0));
  }
  assert.deepEqual(makeEndlessWave(289),makeEndlessWave(289));
});

test('both evolutions have different battle roles, fixed price per base tower and bilingual copy', () => {
  assert.deepEqual(evolutionChoices('arrow').map(x=>x.id),['siege','volley']);
  assert.deepEqual(evolutionChoices('frost').map(x=>x.id),['icebind','brittle']);
  for (const id of ['arrow','frost','thunder','blade','bell','mortar','venom','solar','wind','arcane']) {
    const pair = evolutionChoices(id);
    assert.equal(pair.length,2,id);
    assert.equal(pair[0].cost,pair[1].cost,id);
    assert.notDeepEqual(pair[0].stats,pair[1].stats,id);
  }
  assert.ok(EVOLUTIONS.siege.stats.range>EVOLUTIONS.volley.stats.range);
  assert.equal(EVOLUTIONS.volley.stats.armorBreak,0);
  assert.equal(EVOLUTIONS.brittle.stats.frostVuln,.45);
  assert.equal(EVOLUTIONS.icebind.stats.frostVuln,0);
  assert.ok(Object.values(EVOLUTIONS).every(x=>x.zh && x.en && x.tipZh && x.tipEn && x.cost>0));
});

test('endless record stays in its own storage key and survives re-read', () => {
  const old=global.localStorage;
  const data=new Map([['lantern-best-wave','3']]);
  global.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  try { assert.equal(readEndlessBest(),0); storeEndlessBest(12); assert.equal(readEndlessBest(),12); assert.equal(data.get('lantern-best-wave'),'3'); }
  finally { global.localStorage=old; }
});
