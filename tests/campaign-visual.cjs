const { chromium, devices } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { buildSync } = require('esbuild');
const out=process.env.CAMPAIGN_RENDER_DIR||'test-output/campaign';
const base=process.env.LANTERN_URL||'http://127.0.0.1:8919/';
const server=process.env.LANTERN_URL?null:spawn('python3',['-m','http.server','8919','--bind','127.0.0.1'],{stdio:'ignore'});
const campaignModule={exports:{}};
new Function('module','exports','require',buildSync({entryPoints:['src/campaignConfig.ts'],bundle:true,platform:'node',write:false}).outputFiles[0].text)(campaignModule,campaignModule.exports,require);
const { CAMPAIGN_STAGES }=campaignModule.exports;
const expected=['snow_bastion','mirror_lake','plum_pass','jade_bamboo','iron_forge','cloud_temple','salt_marsh','sunken_ruins','scarlet_city','storm_citadel'];
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const helper=process.env.LANTERN_CHROMIUM_HELPER&&require(process.env.LANTERN_CHROMIUM_HELPER);
 const b=await chromium.launch({headless:true,executablePath:helper?await helper.executablePath():process.env.LANTERN_CHROMIUM,args:[...(helper?helper.args:[]),'--enable-unsafe-swiftshader','--no-sandbox','--use-gl=angle','--use-angle=swiftshader']});
 try {
  const mobile=process.env.CAMPAIGN_MOBILE==='1';
  const p=await b.newPage(mobile?{...devices['iPhone 13'],reducedMotion:'reduce',deviceScaleFactor:1}:{viewport:{width:880,height:550},reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.on('response',r=>{if(r.status()>=400&&(!process.env.PRE_ART||!r.url().includes('/assets/ui/')))errors.push(r.status()+' '+r.url())});
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.game?.state.screen==='title',null,{timeout:90000});
  assert.deepEqual(await p.locator('#title-stage-grid .stage-card').evaluateAll(xs=>xs.map(x=>x.dataset.stageId)),expected);
  if(!process.env.PRE_ART){
   await p.evaluate(()=>document.querySelectorAll('#title-stage-grid img').forEach(x=>x.loading='eager'));
   await p.waitForFunction(()=>[...document.querySelectorAll('#title-stage-grid img')].every(x=>x.naturalWidth>0),null,{timeout:60000});
  }
  await p.screenshot({path:out+(mobile?'/mobile-atlas.png':'/atlas.png')});
  const maps=mobile?['cloud_temple','storm_citadel']:(process.env.CAMPAIGN_MAPS?.split(',')||expected.slice(3));
  for(const id of maps){
    await p.locator('#title-stage-grid [data-stage-id="'+id+'"]')[mobile?'tap':'click']();
    await p.locator('#btn-start-game')[mobile?'tap':'click']();
    await p.waitForFunction(id=>window.game.state.screen==='preview'&&window.game.state.stageId===id,id);
    assert.equal(await p.evaluate(()=>window.game.state.waveActive),false);
    await p.screenshot({path:out+'/'+(mobile?'mobile-':'')+id+'.png',timeout:90000});
    console.log('Captured',id,mobile?'mobile':'desktop');
    if(mobile && id==='storm_citadel'){
      await p.locator('#btn-deploy').tap();
      const config=JSON.parse(JSON.stringify(CAMPAIGN_STAGES[id]));
      const point=await p.evaluate(async cfg=>{
        const THREE=await import(new URL('vendor/three/build/three.module.js',location.href).href);
        const canvas=document.getElementById('game-canvas');
        const rect=canvas.getBoundingClientRect();
        const aspect=rect.width/rect.height;
        const cam=new THREE.PerspectiveCamera(36,aspect,.5,180);
        const center=new THREE.Vector3(cfg.cameraTarget.x,cfg.cameraTarget.y,cfg.cameraTarget.z);
        cam.position.copy(center).addScaledVector(new THREE.Vector3(cfg.cameraOffset.x,cfg.cameraOffset.y,cfg.cameraOffset.z),aspect<1.28?Math.min(2.55,1.28/Math.max(.45,aspect)):1);
        cam.lookAt(center);cam.updateMatrixWorld();
        const sock=cfg.sockets[1];
        const clip=new THREE.Vector3(sock.x,sock.y+.5,sock.z).project(cam);
        return [rect.left+(clip.x+1)*rect.width/2,rect.top+(1-clip.y)*rect.height/2];
      },config);
      await p.touchscreen.tap(point[0],point[1]);
      await p.locator('.tower-card').filter({hasText:'曜陽鏡'}).waitFor({state:'visible'});
      await p.locator('.tower-card').filter({hasText:'曜陽鏡'}).tap();
      assert.equal(await p.evaluate(()=>window.game.state.towersBuilt),1);
      await p.screenshot({path:out+'/mobile-build.png',timeout:90000});
    }else await p.locator('#btn-preview-back')[mobile?'tap':'click']();
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close();server?.kill();}
})().catch(error=>{console.error(error);process.exitCode=1;server?.kill();});
