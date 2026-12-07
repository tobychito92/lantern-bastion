const assert = require('node:assert/strict');
const {chromium}=require('playwright');
const server = process.env.LANTERN_URL ? null
 : require('node:child_process').spawn('python3', ['-m','http.server','8932','--bind','127.0.0.1'],{stdio:'ignore'});
const source = process.env.LANTERN_CHROMIUM_HELPER;
const helper = source ? require(source).default ?? require(source) : null;
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:helper ? await helper.executablePath() : process.env.LANTERN_CHROMIUM,args:[...(helper?.args ?? []),'--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:1100,height:740},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.LANTERN_URL ?? 'http://127.0.0.1:8932/',{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.game?.state.screen==='title',null,{timeout:60000});
 await p.locator('#btn-endless').click();
 await p.getByRole('heading',{name:'無盡風雪',exact:true}).waitFor();
 await p.locator('#btn-deploy').click();
 assert.match(await p.locator('#hud-wave').innerText(),/1\/∞/);
 assert.equal(await p.evaluate(()=>window.game.state.endless),true);
 assert.ok(await p.evaluate(()=>window.game.state.prepRemaining>12));
 await p.evaluate(()=>{const g=window.game;if(!g.state.lowFx)g.toggleLowFx();g.selectSocket(1);});
 await p.locator('.tower-card').filter({hasText:'穿雲箭樓'}).click();
 await p.locator('.menu-actions .btn-primary').click();
 await p.locator('.menu-actions .btn-primary').click();
 await p.locator('[data-evolution="volley"]').waitFor();
 await p.locator('[data-evolution="volley"]').click();
 assert.equal(await p.evaluate(()=>window.game.getTowersInfo()[0].evolution),'volley');
 assert.equal(await p.locator('[data-evolution]').count(),0);
 if (process.env.LANTERN_CAPTURE) await p.screenshot({path:process.env.LANTERN_CAPTURE});
 const report=await p.evaluate(()=>{
  const g=window.game;
  g.selectSocket(null);
  const phases=[];let boss=false, frostMark=false;
  for(let i=0;i<3600&&g.state.endlessBest<9&&g.state.lives>0;i++){
   g.sim(.10);
   const corps=g.getEnemiesInfo();
   if(corps.some(e=>e.frostMarkPct>=.45))frostMark=true;
   if(corps.some(e=>e.role==='boss'))boss=true;
   if(!g.state.waveActive && g.state.endlessBest>0 && phases.length<g.state.endlessBest){
    phases.push({round:g.state.endlessBest, hp:g.state.lives,gold:g.state.gold});
    for(const [slot,t] of [[4,'frost'],[0,'solar'],[3,'mortar'],[6,'thunder'],[7,'wind'],[5,'arcane'],[2,'venom'],[8,'arrow']]){
      if(g.buildTower(slot,t)) break;
    }
    const frost=g.getTowersInfo().find(t=>t.towerId==='frost');
    if(frost && g.state.gold>=240){
      g.upgradeTower(frost.socketId);g.upgradeTower(frost.socketId);g.evolveTower(frost.socketId,'brittle');
    }
   }
  }
  return {phases,frostMark,boss,state:{...g.state}};
 });
 console.log('Endless played report:',JSON.stringify(report));
 assert.ok(report.frostMark);
 assert.ok(report.boss);
 assert.ok(report.state.endlessBest>=9);
 await p.evaluate(()=>{window.game.restart();});
 assert.equal(await p.evaluate(()=>window.game.state.endless),true);
 await p.locator('#btn-deploy').click();
 const icebound=await p.evaluate(()=>{
  const g=window.game;g.buildTower(0,'arrow');g.buildTower(4,'frost');g.upgradeTower(4);g.upgradeTower(4);
  let seen=false;
  for(let i=0;i<750;i++){
   g.sim(.10);
   if(g.state.gold>=105&&!g.getTowersInfo().find(t=>t.socketId===4).evolution)g.evolveTower(4,'icebind');
   if(g.getEnemiesInfo().some(e=>e.stunTimer>0)){seen=true;break;}
  }
  return {freeze:seen, id:g.getTowersInfo().find(t=>t.socketId===4).evolution};
 });
 assert.deepEqual(icebound,{freeze:true,id:'icebind'});
 await p.reload();
 await p.waitForFunction(()=>window.game?.state.screen==='title');
 assert.match(await p.locator('#btn-endless').innerText(),/9/);
 assert.equal(await p.evaluate(()=>window.game.state.endless),false);
 await p.locator('#btn-start-game').click();
 await p.locator('#btn-deploy').click();
 assert.match(await p.locator('#hud-wave').innerText(),/1\/8/);
 assert.equal(await p.evaluate(()=>window.game.state.endless),false);
 assert.deepEqual(errors,[]);
 console.log('PASS Endless UI, legal menu evolution, actual combat and persistence, standard campaign unchanged');
}finally{await browser.close();server?.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;server?.kill();});
