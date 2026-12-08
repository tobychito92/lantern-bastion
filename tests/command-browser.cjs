const {chromium,devices}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const port=8937;
const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{stdio:'ignore'});
const custom=process.env.LANTERN_CHROMIUM_HELPER && require(process.env.LANTERN_CHROMIUM_HELPER);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:custom?await custom.executablePath():process.env.LANTERN_CHROMIUM,
  args:[...(custom?.args ?? []).filter(a=>a!=='--single-process'),'--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  for (const mobile of [false,true]) {
   const page=await browser.newPage(mobile?{...devices['iPhone 13'],deviceScaleFactor:1,reducedMotion:'reduce'}:{viewport:{width:950,height:700}});
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+port+'/');
   await page.waitForFunction(()=>window.game?.state.screen==='title',null,{timeout:60000});
   await page.evaluate(()=>{const g=window.game;if(!g.state.lowFx)g.toggleLowFx();g.selectStage('mirror_lake');});
   await page.locator('#btn-deploy').click();
   const targets=await page.evaluate(()=>{
    const g=window.game, q=id=>document.querySelector(id);
    const start=g.state.prepRemaining;
    q('#btn-speed').click();q('#btn-speed').click();
    const speed=g.state.speed;
    g.sim(1);
    const prep=start-g.state.prepRemaining;
    if(!g.buildTower(1,'arrow'))throw Error('Could not build');
    g.selectSocket(1);
    const modes=[...q('#tower-target-mode').options].map(o=>o.value);
    const readouts=q('.tower-live-stats').textContent;
    return {speed,prep,modes,readouts};
   });
   assert.equal(targets.speed,3);
   assert.ok(Math.abs(targets.prep-1)<.001);
   assert.deepEqual(targets.modes,['front','health','fast','shield']);
   assert.match(targets.readouts,/DPS [1-9].*累計傷害 0/);
   // Select an actual HUD option rather than assigning under the engine.
   await page.locator('#tower-target-mode').selectOption('shield');
   const action=await page.evaluate(()=>{
    const q=id=>document.querySelector(id),g=window.game;
    if(g.getTowersInfo()[0].targetMode!=='shield')throw Error('Target mode not applied');
    // Verify placement/command hitboxes in one DOM state before closing.
    const bounds=['#btn-call-wave','#btn-beacon','#btn-speed'].map(id=>q(id).getBoundingClientRect().toJSON());
    const gold=g.state.gold, bonus=Math.floor(g.state.prepRemaining*1.5);
    q('#btn-call-wave').click();
    const rewarded=g.state.gold-gold;
    const second=g.callWaveEarly();
    q('#btn-beacon').click();
    const lit=g.state.beaconRemaining;
    const litReadout=q('.tower-live-stats').textContent;
    g.pause();g.sim(1);const frozen=g.state.beaconRemaining;g.resume();
    g.sim(1);
    return {bonus,rewarded,second,lit,frozen,remaining:g.state.beaconRemaining,cooldown:g.state.beaconCooldown,litReadout,bounds,width:innerWidth,height:innerHeight};
   });
   assert.equal(action.rewarded,action.bonus);
   assert.equal(action.second,false);
   assert.equal(action.lit,6);
   assert.equal(action.frozen,6);
   assert.ok(Math.abs(action.remaining-3)<.001);
   assert.ok(Math.abs(action.cooldown-31)<.001);
   assert.notEqual(action.litReadout,targets.readouts);
   assert.ok(action.bounds.every(b=>b.left>=0&&b.right<=action.width+.5&&b.bottom<=action.height+.5&&b.width>20));
   const battle=await page.evaluate(()=>{
    const g=window.game;
    for(let i=0;i<135 && g.getTowersInfo()[0].damageDone===0 && g.state.waveActive;i++)g.sim(.1);
    return {damage:g.getTowersInfo()[0].damageDone, readouts:document.querySelector('.tower-live-stats').textContent};
   });
   assert.ok(battle.damage>0);
   if(!mobile){
    const completed=await page.evaluate(()=>{
     const g=window.game; g.selectStage('snow_bastion');g.deploy();g.selectSocket(null);
     g.buildTower(1,'arrow');g.buildTower(4,'arrow');g.buildTower(0,'arrow');
     const click=x=>document.getElementById(x).click();
     click('btn-speed');click('btn-speed');
     for(let n=0;n<8&&g.state.screen==='playing';n++){
      for(const t of g.getTowersInfo())while(g.upgradeTower(t.socketId)){}
      for(const socket of [0,2,3,5,6,7,8])g.buildTower(socket,'arrow');
      g.callWaveEarly();click('btn-beacon');
      for(let i=0;i<300&&g.state.waveActive;i++)g.sim(.22);
     }
     return {screen:g.state.screen,stars:g.state.runStars,hp:g.state.lives,
      text:document.querySelector('#end-stars').textContent,
      record:JSON.parse(localStorage.getItem('lantern-bastion:campaign-stars-v1'))?.snow_bastion};
    });
    assert.equal(completed.screen,'victory');
    assert.equal(completed.stars,completed.hp===20?3:completed.hp>=12?2:1);
    assert.equal(completed.record,completed.stars);
    assert.equal(completed.text,'★'.repeat(completed.stars)+'☆'.repeat(3-completed.stars));
    await page.reload();
    await page.waitForFunction(()=>window.game?.state.screen==='title');
    assert.match(await page.locator('#title-stage-grid [data-stage-id="snow_bastion"] .stage-stars').innerText(),/★/);
    const bell=await page.evaluate(()=>{
      const g=window.game;
      g.startEndless();g.deploy();
      const initial=g.state.gold;
      if(!g.buildTower(0,'bell'))throw Error('first bell rejected');
      g.selectSocket(1);
      const menu=[...document.querySelectorAll('.tower-card')].find(card=>card.textContent.includes('鳴鐘臺')).textContent;
      if(!g.buildTower(1,'bell'))throw Error('second bell rejected');
      const spent=initial-g.state.gold;
      const before=g.state.gold;g.sellTower(1);
      return {spent,refund:g.state.gold-before,menu};
    });
    assert.equal(bell.spent,210);
    assert.ok(bell.refund < 95);
    assert.match(bell.menu,/重複鳴鐘費 \+20/);
    console.log('Campaign completion',completed);
   }
   await page.close();
   console.log(mobile?'PASS phone: command bar fits and controls affect real WebGL battle':'PASS desktop: commands, active skill, actual tower damage and target policy');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.kill();}
})().catch(e=>{console.error(e);server.kill();process.exitCode=1;});
