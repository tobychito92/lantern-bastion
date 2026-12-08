const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {buildSync}=require('esbuild');
const THREE_PATH=path.resolve('vendor/three/build/three.module.js');
const code=buildSync({stdin:{contents:"export { Scene } from 'three'; export { WaveRouteVisual } from './src/waveRouteVisual';",resolveDir:process.cwd()},
  alias:{three:THREE_PATH},bundle:true,platform:'node',write:false}).outputFiles[0].text;
const box={exports:{}};
new Function('module','exports','require',code)(box,box.exports,require);

test('dual ground previews use both real lanes, animate, respect low FX, and remove stale lights',()=>{
  const {WaveRouteVisual, Scene}=box.exports;
  const light=new WaveRouteVisual(new Scene());
  const world={getPathLength:()=>32,samplePath(t, lane, p, tan){p.set(32*t,lane*.2,lane*5);tan.set(1,0,0);}};
  light.show(world,'mirror_lake:false:4',[{lane:0,ground:true,gliders:false,firstUse:false},{lane:1,ground:true,gliders:false,firstUse:false}]);
  const pips=()=>light.root.children.filter(x=>x.name==='Approach light');
  assert.equal(pips().length,16);
  assert.deepEqual([...new Set(pips().map(x=>x.position.z))],[0,5]);
  const start=pips().map(x=>x.position.x);
  light.update(.34,false);
  assert.ok(pips().every((x,i)=>x.position.x>start[i]));
  light.update(12,true);
  assert.deepEqual(pips().map(x=>x.position.x),start);
  light.hide();assert.equal(light.root.visible,false);
  light.show(world,'plum_pass:false:3',[{lane:1,ground:true,gliders:true,firstUse:true}]);
  assert.equal(pips().length,8);
  assert.ok(pips().every(x=>x.position.z===5));
});
