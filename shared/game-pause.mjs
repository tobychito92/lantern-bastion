const root=document.documentElement;
const mode=root.dataset.arcadeGame;
const $=s=>document.querySelector(s);
const en=()=>root.lang.toLowerCase().startsWith('en');
const copy=()=>en()?['Pause','Paused','Resume']:['暫停','遊戲暫停','繼續'];
const visible=e=>!!(e&&!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
const native={
  yokai:['#btn-pause','#pause-screen .modal-card','#btn-pause-resume'],
  scrap:['#btn-pause','#world-modal:has([data-tab="settings"].active) .binder-panel','#binder-body button[data-arcade-resume]'],
  post:['#btn-pause','#pause-overlay .pause-card','#btn-resume'],
  wash:['#btn-options','#options-drawer[data-mode="playing"]','#btn-resume'],
  bubble:['#btn-gear','#screen-pause .craft-card','#btn-resume'],
  cafe:['#btn-pause','#overlay-layer .title-card:has(#btn-resume)','#btn-resume'],
  bar:['[data-action="pause"]','.cozy-modal:has([data-action="resume"])','[data-action="resume"]']
}[mode];
if(native){
  const [trigger,panel,resume]=native;
  // CSS addresses dynamic HTML too. Only annotate controls on creation, not per frame.
  function mark(){
    const btn=$(trigger), card=$(panel), go=$(resume);
    if(btn&&!btn.hasAttribute('data-arcade-pause')){
      btn.dataset.arcadePause='';
      btn.setAttribute('aria-haspopup','dialog');
      if(mode==='bar'||!btn.getAttribute('aria-label'))btn.setAttribute('aria-label',copy()[0]);
    }
    if(card&&!card.hasAttribute('data-arcade-panel'))card.dataset.arcadePanel='';
    if(go&&!go.hasAttribute('data-arcade-resume'))go.dataset.arcadeResume='';
  }
  const observer=new MutationObserver(records=>{
    if(records.some(r=>(r.type==='attributes'&&r.target.matches('#options-drawer,#world-modal [data-tab]'))||[...r.addedNodes].some(n=>
      n.nodeType===1&&(n.matches?.(`${trigger},${panel},${resume}`)||n.querySelector?.(`${trigger},${panel},${resume}`)))))mark();
  });
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','data-mode']});
  mark();
  // Native Esc bindings are retained. Only synthesize Esc if the game doesn't own it.
  if(mode==='bar'){
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.repeat||e.defaultPrevented||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
      const btn=$(trigger), go=$(resume);
      if(visible(go)){e.preventDefault();go.click();}
      else if(visible(btn)&&!document.querySelector('.cozy-modal')){e.preventDefault();btn.click();}
    });
  }
} else if(['parking','marble','duel','lantern'].includes(mode)){
  const selector={parking:'.hud-right-cluster',marble:'#hud .hud-right',duel:'.mast',lantern:'.hud-controls'}[mode];
  const dialog=document.createElement('dialog');
  dialog.className='arcade-pause-dialog';
  dialog.setAttribute('aria-labelledby','arcade-pause-heading');
  dialog.innerHTML='<div class="arcade-pause-emblem" aria-hidden="true"></div><h2 id="arcade-pause-heading"></h2><button type="button" data-arcade-resume autofocus></button>';
  document.body.append(dialog);
  const resume=dialog.querySelector('button');
  let trigger=null, owner=null, beforeFocus=null;
  const handle=()=>mode==='duel'?window.arcadeDuel:window.game;
  const active=h=>!document.hidden&&(
    mode==='duel'?h?.canPause():
    h?.state?.screen==='playing'&&!(mode==='parking'&&document.querySelector('#picker-modal:not(.hidden),#help-modal:not(.hidden)'))
  );
  function open(){
    if(dialog.open)return false;
    const h=handle();
    if(!active(h)||typeof h.pause!=='function')return false;
    beforeFocus=document.activeElement;
    owner=h;
    h.pause();
    const [,header,label]=copy();
    dialog.querySelector('h2').textContent=header; resume.textContent=label;
    trigger?.setAttribute('aria-expanded','true');
    dialog.showModal();resume.focus();
    return true;
  }
  function close(){
    if(!owner)return;
    const h=owner;owner=null;h.resume();
    trigger?.setAttribute('aria-expanded','false');
    dialog.close();
    if(mode==='duel')document.querySelector('#duel-board')?.focus({preventScroll:true});
    else if(visible(beforeFocus)&&beforeFocus!==resume)beforeFocus.focus({preventScroll:true});
    else trigger?.focus({preventScroll:true});
  }
  resume.addEventListener('click',close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('close',()=>{if(owner)close();});
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.repeat){
      const wasOpen=dialog.open;
      if(wasOpen||open()){e.preventDefault();e.stopImmediatePropagation();if(wasOpen)close();}
    }else if(dialog.open&&e.key!=='Tab'){
      e.stopImmediatePropagation();
      if(!['Enter',' '].includes(e.key))e.preventDefault();
    }
  },true);
  function sync(){
    const anchor=$(selector);
    if(!anchor)return;
    if(!trigger?.isConnected){
      trigger=mode==='lantern'?$('#btn-pause'):document.createElement('button');
      if(!trigger)return;
      trigger.type='button';
      trigger.dataset.arcadePause='';
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.setAttribute('aria-expanded','false');
      trigger.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();open();},true);
      if(mode!=='lantern')anchor.append(trigger);
    }
    const label=copy()[0];
    if(trigger.getAttribute('aria-label')!==label){trigger.setAttribute('aria-label',label);trigger.title=label;}
    if(mode!=='lantern'){const hide=!owner&&!active(handle());if(trigger.hidden!==hide)trigger.hidden=hide;}
  }
  sync();setInterval(sync,160);
}
