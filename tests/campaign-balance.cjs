/**
 * Budget-legal full campaign smoke test.
 * Run: npm run build && node tests/campaign-balance.cjs
 * Set LANTERN_CHROMIUM_HELPER=/path/to/@sparticuz/chromium for headless CI.
 */
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {buildSync}=require('esbuild');
const root=path.resolve(__dirname,'..');
const browserPkg=process.env.LANTERN_CHROMIUM_HELPER&&require(process.env.LANTERN_CHROMIUM_HELPER);
const port=Number(process.env.LANTERN_BALANCE_PORT||8920);
const source=`export {CAMPAIGN_LAYOUTS,CAMPAIGN_STAGES,CAMPAIGN_STAGE_ORDER} from "./src/campaignConfig"; export {TOWERS} from "./src/config";`;
const compiled=buildSync({stdin:{contents:source,resolveDir:root,sourcefile:'balance-config.ts'},bundle:true,platform:'node',write:false}).outputFiles[0].text;
const data={exports:{}};
new Function('module','exports','require',compiled)(data,data.exports,require);
const {CAMPAIGN_LAYOUTS,CAMPAIGN_STAGES,CAMPAIGN_STAGE_ORDER,TOWERS}=JSON.parse(JSON.stringify(data.exports));
const upgradeCost=Object.fromEntries(Object.entries(TOWERS).map(([id,t])=>[id,t.tiers.map(q=>q.cost)]));
const stats=Object.fromEntries(Object.entries(TOWERS).map(([id,t])=>[id,t.tiers.map(q=>[q.range,q.damage/q.cooldown])]));
(async()=>{
  const server=spawn('python3',['-m','http.server',String(port),'--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});
  let browser;
  try {
    browser=await chromium.launch({
      headless:true,executablePath:browserPkg?await browserPkg.executablePath():process.env.LANTERN_CHROMIUM,
      args:[...(browserPkg?browserPkg.args.filter(a=>a!=='--single-process'):[]),'--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
    });
    const page=await browser.newPage({viewport:{width:640,height:440},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`http://127.0.0.1:${port}/`,{timeout:60_000});
    await page.waitForFunction(()=>window.game?.state.screen==='title',null,{timeout:60_000});
    const cases={};const selected=process.env.LANTERN_BALANCE_STAGES?.split(',')||CAMPAIGN_STAGE_ORDER;
    for (const id of selected){
      const result=await page.evaluate(({id,stage,layout,cost,stats})=>{
        const game=window.game;
        if(!game.state.lowFx) game.toggleLowFx();
        const samples=layout.lanes.map(lane=>lane.slice(1).flatMap((b,i)=>{
          const a=lane[i],d=Math.hypot(b.x-a.x,b.z-a.z), n=Math.ceil(d/.4);
          return Array.from({length:n},(_,j)=>[a.x+(b.x-a.x)*(j+.5)/n,a.z+(b.z-a.z)*(j+.5)/n]);
        }));
        const plans=[
          {main:'arrow',anchors:['mortar','solar','arcane','venom','wind']},
          {main:'arrow',anchors:['solar','mortar','arcane','wind','venom']},
          {main:'solar',anchors:['mortar','arcane','wind','venom','arrow']},
          {main:'mortar',anchors:['solar','arrow','arcane','wind','venom']},
        ];
        const results=[];
        for(const plan of plans){
          game.selectStage(id);game.deploy();
          const log=[],phases=new Set();
          const opening=stage.waves[0].groups.map(g=>[g.lane,g.role,g.count]);
          const firstLaneWeight=samples.map((_,li)=>opening.filter(([l])=>l===li).reduce((n,[,,c])=>n+c,0));
          const covering=(pos,range,weight,existing)=>{
            let score=0;
            for(const [li,pts] of samples.entries()){
              for(const [x,z] of pts)if(Math.hypot(pos.x-x,pos.z-z)<range*.96){
                const old=existing.filter(b=>Math.hypot(b.x-x,b.z-z)<stats[b.towerId][b.level-1][0]*.85);
                score+=(weight[li]||.2)/(1+old.length*.69);
              }
            }
            return score;
          };
          const buy=(round)=>{
            const start=game.getTowersInfo().length;
            for(let i=0;i<22;i++){
              const existing=game.getTowersInfo().map(t=>({...t,...stage.sockets[t.socketId]}));
              const available=stage.sockets.filter(s=>!existing.some(t=>t.id===s.id));
              const weights=round===0?firstLaneWeight.map(w=>w?Math.sqrt(w):.12):samples.map(()=>1);
              const liveTypes=new Set(existing.map(t=>t.towerId));
              const threatened=new Set(stage.waves[round].groups.map(g=>g.role));
              const recommendations={
                arcane:threatened.has('burrower')||threatened.has('war_drum')||threatened.has('medic'),
                venom:threatened.has('medic'),
                solar:threatened.has('boss')||threatened.has('vanguard')||threatened.has('shield')||threatened.has('mirror_shield'),
                wind:threatened.has('glider'),
                mortar:threatened.has('splitter')||threatened.has('swarm'),
                thunder:threatened.has('splitter')||threatened.has('swarm'),
                frost:threatened.has('mist_beast')||threatened.has('war_drum'),
              };
              const towerChoices=round===0
                ? [plan.main, ...plan.anchors.slice(0,2),'arrow']
                : [plan.main,...plan.anchors,'thunder','frost','arrow'];
              const choices=[];
              for(const p of available)for(const [k,id] of towerChoices.entries()){
                if(cost[id][0]>game.state.gold)continue;
                const [range,dps]=stats[id][0];
                const identity=(existing.length<2&&id===plan.main?1.30:1)*(1+(recommendations[id]?.58:0))*(liveTypes.has(id)?1:round===0?1:1.16)*(1-k*.016);
                const rated=dps*(id==='mortar'?1.69:id==='venom'?1.22:id==='thunder'?1.40:id==='wind'?1.14:1);
                choices.push([covering(p,range,weights,existing)*rated*identity/cost[id][0],p.id,id]);
              }
              for(const b of existing){
                if(b.level>=3||cost[b.towerId][b.level]>game.state.gold)continue;
                const id=b.towerId, [range,dps]=stats[id][b.level];
                const [,previous]=stats[id][b.level-1];
                const rated=(dps-previous)*(id==='mortar'?1.56:id==='thunder'?1.40:1);
                choices.push([covering(b,range,weights,existing.filter(t=>t.id!==b.id))*rated*(recommendations[id]?1.46:1)/cost[id][b.level],b.id,null]);
              }
              choices.sort((a,b)=>b[0]-a[0]);
              if(!choices.length)break;
              const [score,socket,id]=choices[0];
              if(!score||!(id?game.buildTower(socket,id):game.upgradeTower(socket)))break;
            }
            return game.getTowersInfo().length-start;
          };
          for(let ix=0;ix<stage.waves.length;ix++){
            const towers=buy(ix);const planState=game.getTowersInfo().map(t=>`${t.socketId}:${t.towerId}:${t.level}`);
            const prep=game.state.prepRemaining;
            game.sim(prep+.025);if(!game.state.waveActive)throw Error(`auto-start failed ${id} wave ${ix+1}`);
            for(let t=0; t<420 && game.state.waveActive;t++){
              game.sim(.25);
              const bossBar=document.querySelector('#boss-bar');const phase=document.querySelector('#boss-phase')?.textContent?.trim();
              if(bossBar?.classList.contains('visible')&&phase)phases.add(phase);
            }
            if(game.state.gold<0)throw Error(`negative gold ${id} wave ${ix+1}`);
            log.push({wave:ix+1,lives:game.state.lives,gold:game.state.gold,towers,plan:planState,kill:game.state.kills});
            if(game.state.screen!=='playing') break;
            if(game.state.waveActive)throw Error(`wave stuck ${id} wave ${ix+1}`);
          }
          const result={won:game.state.screen==='victory',lives:game.state.lives,log,phases:[...phases]};
          results.push(result);
          if(result.won&&result.phases.length>=3)return result;
        }
        return results.sort((a,b)=>Number(b.won)-Number(a.won)||b.lives-a.lives||b.log.length-a.log.length)[0];
      },{id,stage:CAMPAIGN_STAGES[id],layout:CAMPAIGN_LAYOUTS[id],cost:upgradeCost,stats});
      cases[id]=result;
      console.log(id,result.won?'VICTORY':'DEFEAT',`gate ${result.lives}, ${result.log.length} waves`, 'boss phases:',result.phases.join(' / '),JSON.stringify(result.log));
    }
    if(process.env.LANTERN_BALANCE_REPORT)fs.writeFileSync(process.env.LANTERN_BALANCE_REPORT,JSON.stringify(cases,null,2));
    assert.deepEqual(errors,[]);
    assert.ok(Object.values(cases).every(v=>v.won),'not all tested maps fell within a legal build strategy');
    const testedAbilities=new Set(selected.map(id=>CAMPAIGN_STAGES[id].bossAbility));
    assert.ok(Object.values(cases).some(v=>v.phases.some(p=>p.includes('預警'))),'boss telegraph not observed');
    if(!process.env.LANTERN_BALANCE_STAGES)for(const ability of testedAbilities){
      const encounters=selected.filter(id=>CAMPAIGN_STAGES[id].bossAbility===ability).flatMap(id=>cases[id].phases);
      assert.ok(encounters.some(p=>p.includes('預警'))&&encounters.some(p=>/護甲|護咒|屏障/.test(p))&&encounters.some(p=>p.includes('易傷')),`missing telegraph, protection or vulnerability for ${ability}`);
    }
    console.log('PASS: each tested stage has a budget-legal automated victory; boss phases visible.');
  }finally{await browser?.close();server.kill()}
})().catch(error=>{console.error(error);process.exitCode=1});
