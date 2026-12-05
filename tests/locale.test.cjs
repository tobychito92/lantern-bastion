const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {buildSync}=require('esbuild');
const m={exports:{}};
const code=buildSync({entryPoints:[path.join(__dirname,'../src/config.ts')],platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text;
new Function('module','exports','require',code)(m,m.exports,require);
const {STAGES,TOWERS,ENEMIES}=m.exports;
const catalog=require('../src/content.en.json');
const han=/\p{Script=Han}/u;
test('every Chinese stage, boss, wave, lane, tower, enemy and platform label has an English counterpart',()=>{
 const required=new Set();
 const visit=v=>{if(typeof v==='string'&&han.test(v))required.add(v);else if(v&&typeof v==='object')Object.values(v).forEach(visit)};
 [STAGES,TOWERS,ENEMIES].forEach(visit);
 assert.equal(Object.keys(STAGES).length,10);
 assert.equal(Object.keys(TOWERS).length,10);
 assert.equal(Object.keys(ENEMIES).length,12);
 assert.equal(Object.values(STAGES).reduce((n,s)=>n+s.waves.length,0),61);
 assert.ok(required.size>=450);
 for(const key of required)assert.ok(catalog[key]?.trim()&&!han.test(catalog[key]),key);
});
