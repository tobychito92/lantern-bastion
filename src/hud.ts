import { localize, onLocaleChange, tr } from './locale';
import { EVOLUTIONS, evolutionChoices } from './evolutions';
import { TARGET_MODES, BEACON_RATE } from './combatRules';
import type { TargetMode } from './combatRules';
import * as THREE from 'three';
import {
  ENEMIES,
  ENEMY_ORDER,
  SELL_REFUND_RATE,
  STAGE_ORDER,
  STAGES,
  TOWER_ORDER,
  TOWERS,
} from './config';
import { GameController } from './game';
import { AudioSystem } from './audio';
import { BossAbility, BossPhase, HudSnapshot, TowerId, TowerTierSpec, WaveLaneBadge } from './types';

const LANE_PICTOGRAMS: Record<WaveLaneBadge['kind'], string> = {
  main: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 13L7 4L10 9L12 6L14 13H2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  north: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 13V3M8 3L4.5 6.5M8 3L11.5 6.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  south: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3V13M8 13L4.5 9.5M8 13L11.5 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  east: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 12H7V8H11V4H14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  west: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2.5L14.2 13.5H1.8L8 2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 6.5V9.5M8 11.4V11.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  dual: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 4H8L11 8M2 12H8L11 8M11 8H14.5M12.5 5.8L14.7 8L12.5 10.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const TOWER_PICTOGRAMS: Record<TowerId, string> = {
  arrow: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 13L13 3M13 3H8.5M13 3V7.5" stroke="#fcd34d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  frost: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 2V14M2 8H14M4 4L12 12M12 4L4 12" stroke="#67e8f9" stroke-width="1.4" stroke-linecap="round"/></svg>',
  thunder: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M9.5 1.8L4 9H8.2L6.5 14.2L12 7H7.8L9.5 1.8Z" stroke="#c4b5fd" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  blade: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="2.2" stroke="#fb923c" stroke-width="1.4"/><path d="M8 2C10.5 2 12 3.5 11.2 5.6M14 8C14 10.5 12.5 12 10.4 11.2M8 14C5.5 14 4 12.5 4.8 10.4M2 8C2 5.5 3.5 4 5.6 4.8" stroke="#fb923c" stroke-width="1.4" stroke-linecap="round"/></svg>',
  bell: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 11V7.2C4.5 5 6 3.5 8 3.5C10 3.5 11.5 5 11.5 7.2V11L13 12.5H3L4.5 11Z" stroke="#fbbf24" stroke-width="1.4" stroke-linejoin="round"/><circle cx="8" cy="13.8" r="0.9" fill="#fbbf24"/></svg>',

  mortar: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M2 13h12M5 11l5-6 3 2-4 5M10 3l2-1 2 1" stroke="#ff9c58" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  venom: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M8 2C7 4 4 7 4 10a4 4 0 008 0c0-3-3-6-4-8Z" stroke="#a9ef72" stroke-width="1.5"/><path d="M6 10c0 1 1 2 2 2" stroke="#a9ef72" stroke-width="1.2" stroke-linecap="round"/></svg>',
  solar: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="3.2" stroke="#ffe5a0" stroke-width="1.5"/><path d="M8 1v2M8 13v2M1 8h2m10 0h2M3 3l1 1m8 8 1 1m0-10-1 1M4 12l-1 1" stroke="#ffe5a0" stroke-width="1.4" stroke-linecap="round"/></svg>',
  wind: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="M2 6h8c3 0 3-4 0-4M1 9h12c2.5 0 2.5 4 0 4M3 12h5c2 0 2 3 0 3" stroke="#93f3f2" stroke-width="1.5" stroke-linecap="round"/></svg>',
  arcane: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true"><path d="m8 1 6 7-6 7-6-7 6-7Zm0 4v6M5 8h6" stroke="#dcb0ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const STAGE_TERRAIN:Record<string,string> = { snow_bastion:'山城',mirror_lake:'冰湖',plum_pass:'雙路關隘',
jade_bamboo:'竹谷',iron_forge:'熔爐峽道',cloud_temple:'浮崖道觀',salt_marsh:'鹽澤水寨',
sunken_ruins:'地底古陵',scarlet_city:'皇城街巷',storm_citadel:'天台絕壁' };

const BOSS_ABILITY_LABELS: Record<BossAbility, Record<BossPhase,string>>={
  armor:{march:'鐵陣行軍',telegraph:'鐵震預警 · 旋刃破甲可阻截',shield:'鐵陣護甲 · 用曜陽／破甲',vulnerable:'鐵甲破裂 · 易傷 +68%'},
  swarm:{march:'召魂行軍',telegraph:'招魂預警 · 用鎮魂封咒',shield:'召群護咒 · 鎮魂可穿透',vulnerable:'法陣中斷 · 易傷 +68%'},
  haste:{march:'風雷行軍',telegraph:'奔雷預警 · 用御風削弱',shield:'風雷屏障 · 御風抑制衝鋒',vulnerable:'雷陣崩解 · 易傷 +68%'},
};

const BOSS_PHASE_LABELS: Record<BossPhase, { text: string; cls: string }> = {
  march: { text: '寒霜行軍', cls: '' },
  telegraph: { text: '蓄力結盾預警！', cls: 'telegraph' },
  shield: { text: '寒霜護盾（減傷）', cls: '' },
  vulnerable: { text: '核心破防（易傷 +50%）', cls: 'vulnerable' },
};

function formatTierStatsLine(towerId: string, tier: TowerTierSpec): string {
  if (towerId === 'bell') {
    const pct = Math.round((tier.buffRatePct ?? 0.15) * 100);
    const dur = (tier.buffDuration ?? 3.2).toFixed(1);
    return `${tr("鼓舞範圍","Buff radius")} ${tier.range} • ${tr("攻速","Attack speed")} +${pct}% • ${tr("持續","Duration")} ${dur}s / ${tr("間隔","Cooldown")} ${tier.cooldown.toFixed(1)}s ${tr("（不疊加）","(does not stack)")}`;
  }
  if (towerId === 'blade') {
    const brk = Math.round((tier.armorBreak ?? 0.25) * 100);
    return `${tr("傷害","Damage")} ${tier.damage} • ${tr("間隔","Cooldown")} ${tier.cooldown.toFixed(2)}s • ${tr("射程","Range")} ${tier.range} • ${tr("破甲","Armor break")} +${brk}%`;
  }
  if (towerId === 'frost' && tier.slowPct) {
    const slow = Math.round(tier.slowPct * 100);
    return `${tr("傷害","Damage")} ${tier.damage} • ${tr("間隔","Cooldown")} ${tier.cooldown.toFixed(2)}s • ${tr("射程","Range")} ${tier.range} • ${tr("緩速","Slow")} ${slow}%`;
  }
  if (towerId === 'thunder' && tier.chainCount) {
    return `${tr("傷害","Damage")} ${tier.damage} • ${tr("間隔","Cooldown")} ${tier.cooldown.toFixed(2)}s • ${tr("射程","Range")} ${tier.range} • ${tier.chainCount} ${tr("連雷","chain hits")}`;
  }
  return `${tr("傷害","Damage")} ${tier.damage} • ${tr("間隔","Cooldown")} ${tier.cooldown.toFixed(2)}s • ${tr("射程","Range")} ${tier.range}`;
}

export class HudController {
  private game: GameController;
  private audio: AudioSystem;
  private camera: THREE.Camera;

  private elStageName = document.getElementById('hud-stage-name')!;
  private elGold = document.getElementById('hud-gold')!;
  private elHp = document.getElementById('hud-hp')!;
  private elWave = document.getElementById('hud-wave')!;
  private elWavePreview = document.getElementById('hud-wave-preview')!;
  private elHint = document.getElementById('hud-hint')!;

  private uiLayer = document.getElementById('ui-layer')!;
  private preview = document.getElementById('battle-preview')!;
  private previewTitle = document.getElementById('preview-title')!;
  private previewTerrain = document.getElementById('preview-terrain')!;
  private previewThreat = document.getElementById('preview-threat')!;
  private previewBoss = document.getElementById('preview-boss')!;
  private btnDeploy = document.getElementById('btn-deploy') as HTMLButtonElement;
  private btnPreviewBack = document.getElementById('btn-preview-back') as HTMLButtonElement;
  private waveStatus = document.getElementById('wave-status')!;
  private waveStatusCopy = document.getElementById('wave-status-copy')!;
  private waveCountdown = document.getElementById('wave-countdown')!;
  private waveTimeline = document.getElementById('wave-timeline')!;
  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnCallWave = document.getElementById('btn-call-wave') as HTMLButtonElement;
  private btnBeacon = document.getElementById('btn-beacon') as HTMLButtonElement;
  private endStars = document.getElementById('end-stars')!;
  private towerStatsLine: HTMLElement | undefined;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
  private btnStageSelect = document.getElementById('btn-stage-select') as HTMLButtonElement;
  private btnLowFx = document.getElementById('btn-low-fx') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private bossBar = document.getElementById('boss-bar')!;
  private bossNameEl = document.getElementById('boss-name')!;
  private bossPhaseEl = document.getElementById('boss-phase')!;
  private bossFillEl = document.getElementById('boss-fill')!;

  private socketMenu = document.getElementById('socket-menu')!;
  private screenTitle = document.getElementById('screen-title')!;
  private screenStages = document.getElementById('screen-stages')!;
  private screenGuide = document.getElementById('screen-guide')!;
  private screenEnd = document.getElementById('screen-end')!;
  private titleStageGrid = document.getElementById('title-stage-grid')!;
  private modalStageGrid = document.getElementById('modal-stage-grid')!;
  private guideContent = document.getElementById('guide-content')!;

  private endTitle = document.getElementById('end-title')!;
  private endSubtitle = document.getElementById('end-subtitle')!;
  private endDesc = document.getElementById('end-desc')!;
  private endWave = document.getElementById('end-wave')!;
  private endKills = document.getElementById('end-kills')!;
  private endHp = document.getElementById('end-hp')!;

  private btnEndless = document.getElementById('btn-endless') as HTMLButtonElement;
  private btnStartGame = document.getElementById('btn-start-game') as HTMLButtonElement;
  private btnTitleGuide = document.getElementById('btn-title-guide') as HTMLButtonElement;
  private btnCloseStages = document.getElementById('btn-close-stages') as HTMLButtonElement;
  private btnCloseGuide = document.getElementById('btn-close-guide') as HTMLButtonElement;
  private btnGuideTabTowers = document.getElementById('guide-tab-towers') as HTMLButtonElement;
  private btnGuideTabEnemies = document.getElementById('guide-tab-enemies') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnEndStages = document.getElementById('btn-end-stages') as HTMLButtonElement;

  private lastSnap: HudSnapshot | null = null;
  private lastMenuKey = '';
  private lastStageCardsKey = '';
  private lastWavePreviewKey = '';
  private stageModalOpen = false;
  private guideModalOpen = false;
  private guideTab: 'towers' | 'enemies' = 'towers';

  constructor(game: GameController, audio: AudioSystem, camera: THREE.Camera) {
    this.game = game;
    this.audio = audio;
    this.camera = camera;
    this.btnStartGame.disabled = false;
    const renderStart = () => { this.btnStartGame.innerHTML = tr('預覽戰場', 'Preview battlefield') + ' <span aria-hidden="true">↗</span>'; };
    renderStart();
    this.btnEndless.disabled = false;
    this.btnEndless.addEventListener('click', () => this.game.startEndless());
    this.btnTitleGuide.disabled = false;

    for (const el of [
      this.socketMenu,
      this.screenTitle,
      this.screenStages,
      this.screenGuide,
      this.screenEnd,
    ]) {
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }

    this.btnStartGame.addEventListener('click', (e) => {
      e.stopPropagation();
      this.stageModalOpen = false;
      this.guideModalOpen = false;
      this.screenStages.classList.remove('open');
      this.screenGuide.classList.remove('open');
      this.game.startGame();
    });

    this.btnTitleGuide.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play('ui');
      this.openGuideModal();
    });

    this.btnGuide.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play('ui');
      this.openGuideModal();
    });

    this.btnCloseGuide.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.play('ui');
      this.closeGuideModal();
    });

    this.btnGuideTabTowers.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.play('ui');
      this.guideTab = 'towers';
      this.renderGuideContent();
    });

    this.btnGuideTabEnemies.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.play('ui');
      this.guideTab = 'enemies';
      this.renderGuideContent();
    });

    this.btnDeploy.addEventListener('click', () => this.game.deploy());
    this.btnPreviewBack.addEventListener('click', () => this.game.returnToTitle());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && (this.guideModalOpen || this.stageModalOpen || ['victory', 'gameover'].includes(this.game.screen))) {
        const dialog = this.guideModalOpen ? this.screenGuide : this.stageModalOpen ? this.screenStages : this.screenEnd;
        const items = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
        const index = items.indexOf(document.activeElement as HTMLButtonElement);
        if (items.length && (index === -1 || (e.shiftKey ? index === 0 : index === items.length - 1))) {
          e.preventDefault();
          items[e.shiftKey ? items.length - 1 : 0].focus();
        }
      }
      if (e.key !== 'Escape') return;
      if (this.guideModalOpen) this.closeGuideModal();
      else if (this.stageModalOpen) this.closeStageModal();
      else if (this.game.screen === 'preview') this.game.returnToTitle();
      else if (this.game.selectedSocketId !== null) this.game.selectSocket(null);
    });

    this.btnCallWave.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.callWaveEarly();
    });
    this.btnBeacon.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.lightBeacon();
    });
    this.btnSpeed.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.toggleSpeed();
    });

    this.btnPause.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.togglePause();
    });

    this.btnStageSelect.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.play('ui');
      this.openStageModal();
    });

    this.btnCloseStages.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.play('ui');
      this.closeStageModal();
    });

    this.btnLowFx.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.game.toggleLowFx();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.btnRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.lastMenuKey = '';
      this.stageModalOpen = false;
      this.screenStages.classList.remove('open');
      this.game.restart();
    });

    this.btnEndStages.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.play('ui');
      this.openStageModal();
    });

    this.renderGuideContent();
    onLocaleChange(() => {
      renderStart();
      this.lastMenuKey = this.lastStageCardsKey = this.lastWavePreviewKey = '';
      this.renderGuideContent();
      if (this.lastSnap) this.render(this.game.getHudSnapshot());
    });
  }

  public openStageModal(): void {
    this.guideModalOpen = false;
    this.screenGuide.classList.remove('open');
    this.stageModalOpen = true;
    this.game.menuPaused = true;
    this.screenStages.classList.add('open');
    if (this.lastSnap) {
      this.render(this.lastSnap);
    }
    this.btnCloseStages.focus();
  }

  public closeStageModal(): void {
    this.stageModalOpen = false;
    this.game.menuPaused = this.guideModalOpen;
    this.screenStages.classList.remove('open');
    if (this.lastSnap) {
      this.render(this.lastSnap);
    }
    if (this.game.screen === 'playing') this.btnStageSelect.focus();
    else if (this.game.screen === 'victory' || this.game.screen === 'gameover') this.btnEndStages.focus();
  }

  public openGuideModal(): void {
    this.guideModalOpen = true;
    this.game.menuPaused = true;
    this.renderGuideContent();
    if (this.lastSnap) this.render(this.lastSnap);
    this.btnCloseGuide.focus();
  }

  public closeGuideModal(): void {
    this.guideModalOpen = false;
    this.game.menuPaused = this.stageModalOpen;
    this.screenGuide.classList.remove('open');
    if (this.lastSnap) this.render(this.lastSnap);
    (this.game.screen === 'title' ? this.btnTitleGuide : this.btnGuide).focus();
  }

  private renderGuideContent(): void {
    this.btnGuideTabTowers.classList.toggle('btn-active', this.guideTab === 'towers');
    this.btnGuideTabEnemies.classList.toggle('btn-active', this.guideTab === 'enemies');

    this.guideContent.innerHTML = '';
    if (this.guideTab === 'towers') {
      for (const tId of TOWER_ORDER) {
        const spec = TOWERS[tId];
        const t1 = spec.tiers[0];
        const card = document.createElement('div');
        card.className = 'guide-card';
        card.innerHTML = `
          <div class="guide-card-head">
            <span class="tower-name ${tId}">${TOWER_PICTOGRAMS[tId]} ${localize(spec.title)}</span>
            <span class="guide-cost">${tr(`${t1.cost} 金起`, `From ${t1.cost} gold`)}</span>
          </div>
          <div class="guide-tag">${localize(spec.counterTag)}</div>
          <div class="guide-desc">${localize(t1.desc)}</div>
        `;
        this.guideContent.appendChild(card);
      }
    } else {
      for (const role of ENEMY_ORDER) {
        const spec = ENEMIES[role];
        const card = document.createElement('div');
        card.className = 'guide-card';
        card.innerHTML = `
          <div class="guide-card-head">
            <span class="guide-enemy-name">${localize(spec.name)}</span>
            <span class="guide-cost">${tr("生命", "HP")} ${spec.baseHp} · ${tr("賞金", "Bounty")} ${spec.gold}</span>
          </div>
          <div class="guide-tag">${localize(spec.shortTag)}</div>
          <div class="guide-desc">${localize(spec.guideDesc)}</div>
        `;
        this.guideContent.appendChild(card);
      }
    }
  }

  private renderStageGrids(snap: HudSnapshot): void {
    const key = `${snap.stageId}|${STAGE_ORDER.map(id=>`${Number(Boolean(snap.completedStages[id]))}:${snap.stageStars[id] ?? 0}`).join('|')}`;
    if (key === this.lastStageCardsKey && this.titleStageGrid.children.length > 0 && this.modalStageGrid.children.length > 0) {
      return;
    }
    this.lastStageCardsKey = key;

    const buildCards = (container: HTMLElement, enterPlayingOnClick: boolean): void => {
      const oldScroll=container.scrollTop;
      container.innerHTML = '';
      for (const stageId of STAGE_ORDER) {
        const cfg = STAGES[stageId];
        const cleared = snap.completedStages[stageId];
        const selected = snap.stageId === stageId;
        const chapter = String(STAGE_ORDER.indexOf(stageId) + 1).padStart(2, '0');

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `stage-card${selected ? ' selected' : ''}`;
        card.dataset.stageId = stageId;
        if (!enterPlayingOnClick) card.setAttribute('aria-pressed', String(selected));
        card.innerHTML = `
          <img class="stage-art" src="assets/ui/${stageId}.webp" alt="" width="512" height="768" draggable="false" ${STAGE_ORDER.indexOf(stageId)>4?'loading="lazy"':''}>
          <span class="stage-chapter">${tr(`第 ${chapter} 幕`, `Chapter ${chapter}`)}</span>
          ${snap.stageStars[stageId] ?
            `<span class="stage-badge stage-stars" aria-label="${tr('最高星級','Best stars')} ${snap.stageStars[stageId]}/3">${'★'.repeat(snap.stageStars[stageId]!)}${'☆'.repeat(3-snap.stageStars[stageId]!)}</span>` :
            cleared ? `<span class="stage-badge">✓ ${tr("已通關", "Cleared")}</span>` : ''}
          <span class="stage-card-copy">
            <strong class="stage-card-title">${localize(cfg.title)}</strong>
            <span class="stage-card-meta">${cfg.waves.length} ${tr("波", "waves")} · ${localize(STAGE_TERRAIN[stageId])}</span>
          </span>
        `;

        card.addEventListener('click', (e) => {
          e.stopPropagation();
          this.audio.unlock();
          this.lastMenuKey = '';
          this.lastStageCardsKey = '';
          if (enterPlayingOnClick) {
            this.stageModalOpen = false;
            this.game.menuPaused = false;
            this.screenStages.classList.remove('open');
            this.game.selectStage(stageId, true);
          } else {
            const keyboard = e.detail === 0;
            this.game.selectStage(stageId, false);
            if (keyboard) container.querySelector<HTMLButtonElement>(`[data-stage-id="${stageId}"]`)?.focus();
          }
        });

        container.appendChild(card);
      }
      container.scrollTop=oldScroll;
    };

    buildCards(this.titleStageGrid, false);
    buildCards(this.modalStageGrid, true);
  }

  private renderWavePreview(snap: HudSnapshot): void {
    const previewKey = `${snap.stageId}|${snap.wave}|${snap.waveActive ? 1 : 0}|${snap.wavePreview}`;
    if (previewKey === this.lastWavePreviewKey) return;
    this.lastWavePreviewKey = previewKey;

    const laneHtml = (snap.waveLaneBadges ?? [])
      .map(
        (b) =>
          `<span class="lane-chip ${b.kind}">${LANE_PICTOGRAMS[b.kind] ?? ''}<span>${localize(b.label)}</span></span>`
      )
      .join('');
    const counterHtml =
      snap.waveCounterTower && snap.waveCounterLabel
        ? `<span class="counter-chip">${TOWER_PICTOGRAMS[snap.waveCounterTower]}<span>${tr("推薦：","Tip: ")}${localize(snap.waveCounterLabel)}</span></span>`
        : '';

    if (snap.waveActive) {
      this.elWavePreview.innerHTML = `${laneHtml}<span class="wave-live-txt">${tr("戰鬥中","In combat")}</span>${counterHtml}`;
    } else {
      this.elWavePreview.innerHTML = `${laneHtml}<span class="wave-txt">${snap.wavePreviewEn ? tr(snap.wavePreview, snap.wavePreviewEn) : localize(snap.wavePreview)}</span>${counterHtml}`;
    }
  }

  public render(snap: HudSnapshot): void {
    const previousScreen = this.lastSnap?.screen;
    this.lastSnap = snap;
    const cfg = STAGES[snap.stageId];

    this.btnEndless.textContent = tr('無盡風雪','Endless Snow') +
      (snap.endlessBest > 0 ? tr(` · 紀錄 ${snap.endlessBest}`, ` · Best ${snap.endlessBest}`) : '');
    this.elStageName.textContent = snap.endless ? tr('無盡風雪','Endless Snow') : localize(snap.stageTitle);
    this.elGold.textContent = String(snap.gold);
    this.elHp.textContent = `${snap.coreHp}/${snap.maxCoreHp}`;
    this.elWave.textContent = snap.endless ? `${snap.wave}/∞` : `${snap.wave}/${snap.totalWaves}`;
    this.renderWavePreview(snap);

    const playing = snap.screen === 'playing';
    const previewing = snap.screen === 'preview';
    this.uiLayer.hidden = !playing;
    this.uiLayer.inert = !playing || this.stageModalOpen || this.guideModalOpen;
    this.preview.hidden = !previewing;
    this.preview.inert = !previewing;
    this.screenTitle.inert = snap.screen !== 'title' || this.guideModalOpen;
    if (previewing) {
      this.previewTitle.textContent = snap.endless ? tr("無盡風雪","Endless Snow") : localize(cfg.title);
      this.previewTerrain.textContent = snap.endless ? tr("一關守到底。每 5 波迎戰霜岩巨像。","Hold one fortress for as long as you can. The Frost Colossus arrives every fifth wave.") : localize(cfg.summary);
      this.previewThreat.textContent = snap.endless ? tr(`最高抵禦：${snap.endlessBest} 波`, `Best defended: ${snap.endlessBest} waves`) : `${tr("首波", "First wave")} · ${localize(cfg.waves[0].previewText)} | ${cfg.waves.length} ${tr("波","waves")}`;
      this.previewBoss.hidden=snap.endless||!cfg.bossName;
      const bossTip=cfg.bossAbility==='armor'?'護甲 · 曜陽／旋刃':
        cfg.bossAbility==='swarm'?'召群 · 鎮魂／範圍攻擊':
        cfg.bossAbility==='haste'?'衝鋒 · 御風／鎮魂':'結盾 · 破防後集火';
      this.previewBoss.textContent=cfg.bossName?`${tr("首領","Boss")} · ${localize(cfg.bossName)} | ${localize(bossTip)}`:'';

    }

    this.waveStatus.dataset.phase = snap.paused ? 'paused' : snap.waveActive ? 'combat' : 'prep';
    const waveCopy = snap.paused ? tr("戰局暫停","Paused") : snap.waveActive ? tr(`第 ${snap.wave} 波來襲`, `Wave ${snap.wave} incoming`) : snap.wave === 1 ? tr("開戰倒數","First wave in") : tr("下波倒數","Next wave in");
    if (this.waveStatusCopy.textContent !== waveCopy) this.waveStatusCopy.textContent = waveCopy;
    this.waveCountdown.textContent = snap.waveActive ? '' : tr(`${Math.ceil(snap.prepRemaining)} 秒`, `${Math.ceil(snap.prepRemaining)}s`);
    this.waveTimeline.style.transform = `scaleX(${snap.prepDuration > 0 ? snap.prepRemaining / snap.prepDuration : 0})`;

    this.btnSpeed.textContent = `${snap.speed}×`;
    this.btnSpeed.classList.toggle('btn-active', snap.speed > 1);
    this.btnCallWave.hidden = !playing || snap.waveActive || snap.prepRemaining <= 0;
    this.btnCallWave.disabled = snap.paused;
    this.btnCallWave.textContent = tr('提前迎戰', 'Call wave') + (snap.callBonus > 0 ? ` +${snap.callBonus}◈` : '');
    this.btnBeacon.hidden = !playing;
    this.btnBeacon.disabled = snap.paused || !snap.waveActive || snap.beaconCooldown > 0;
    this.btnBeacon.classList.toggle('is-lit', snap.beaconRemaining > 0);
    this.btnBeacon.textContent = snap.beaconRemaining > 0
      ? tr(`烽火 ${Math.ceil(snap.beaconRemaining)}秒`, `Beacon ${Math.ceil(snap.beaconRemaining)}s`)
      : snap.beaconCooldown > 0
        ? tr(`回氣 ${Math.ceil(snap.beaconCooldown)}秒`, `Beacon · ${Math.ceil(snap.beaconCooldown)}s`)
        : tr('點烽火','Light beacon');
    this.btnBeacon.title = tr(`全場攻擊塔攻速 +${BEACON_RATE*100}%；只在戰鬥時計時`, `+${BEACON_RATE*100}% attack speed for all attack towers; timers run during battles`);
    this.btnBeacon.setAttribute('aria-label', this.btnBeacon.textContent + ' · ' + this.btnBeacon.title);

    this.btnPause.textContent = snap.paused ? tr("繼續","Resume") : tr("暫停","Pause");
    this.btnPause.classList.toggle('btn-active', snap.paused);

    this.btnLowFx.textContent = snap.lowFx ? tr("低特效","Low FX") : tr("特效","FX");
    this.btnLowFx.classList.toggle('btn-active', snap.lowFx);
    this.btnLowFx.setAttribute('aria-pressed', String(snap.lowFx));

    // Boss bar
    if (snap.boss && snap.boss.active) {
      this.bossBar.classList.add('visible');
      this.bossNameEl.textContent = localize(snap.boss.name);
      const pct = Math.max(0, Math.min(100, (snap.boss.hp / snap.boss.maxHp) * 100));
      this.bossFillEl.style.width = `${pct}%`;
      const pInfo = BOSS_PHASE_LABELS[snap.boss.phase];
      this.bossPhaseEl.textContent = localize(snap.boss.ability?BOSS_ABILITY_LABELS[snap.boss.ability][snap.boss.phase]:pInfo.text);
      this.bossPhaseEl.className = `boss-phase-badge ${pInfo.cls}`;
    } else {
      this.bossBar.classList.remove('visible');
    }

    // Hint text (hide on narrow mobile when socket menu is open so it never sits behind the drawer)
    const hideHintForMobileMenu = window.innerWidth <= 640 && snap.selectedSocketId !== null;
    this.elHint.style.display = snap.screen === 'playing' && !hideHintForMobileMenu ? '' : 'none';
    if (snap.paused) {
      this.elHint.textContent = tr("遊戲已暫停 — 可隨時建造、升級或點擊繼續","Paused. You can build, upgrade or resume.");
    } else if (snap.waveActive) {
      this.elHint.textContent = tr(`第 ${snap.wave} 波來襲！點擊築台可隨時增援或升級`, `Wave ${snap.wave} is here! Select a platform to reinforce or upgrade.`);
    } else if (snap.stageId === 'plum_pass' && snap.wave === 3 && !snap.waveActive) {
      this.elHint.textContent = tr("⚠️ 警戒：第 3 波「西峽伏道」即將開啟！請先於左下西峽築台配置防線","Warning: Wave 3 opens the west ravine. Prepare the platforms at lower left.");
    } else {
      this.elHint.textContent = localize(cfg.readyHint);
    }

    this.renderStageGrids(snap);

    // Title / End modals
    this.screenTitle.classList.toggle('open', snap.screen === 'title');
    this.screenGuide.classList.toggle('open', this.guideModalOpen);
    if (snap.screen === 'title') {
      this.stageModalOpen = false;
      this.screenStages.classList.remove('open');

    } else {
      this.screenStages.classList.toggle('open', this.stageModalOpen);
    }

    if ((snap.screen === 'victory' || snap.screen === 'gameover') && !this.stageModalOpen && !this.guideModalOpen) {
      this.screenEnd.classList.add('open');
      this.socketMenu.classList.remove('open');
      if (snap.endless) {
        this.endTitle.textContent = tr('風雪未歇', 'The Snow Never Ends');
        this.endSubtitle.textContent = 'ENDLESS SNOW';
        this.endDesc.textContent = tr(`最高抵禦：${snap.endlessBest} 波`, `Best defended: ${snap.endlessBest} waves`);
      } else if (snap.screen === 'victory') {
        this.endTitle.textContent = localize(cfg.victoryTitle);
        this.endSubtitle.textContent = cfg.victorySubtitle;
        this.endDesc.textContent = localize(cfg.victoryDesc);
      } else {
        this.endTitle.textContent = localize(cfg.defeatTitle);
        this.endSubtitle.textContent = cfg.defeatSubtitle;
        this.endDesc.textContent = localize(cfg.defeatDesc);
      }
      this.endStars.hidden = snap.endless || snap.screen !== 'victory';
      if (!this.endStars.hidden) {
        this.endStars.textContent = '★'.repeat(snap.runStars) + '☆'.repeat(3 - snap.runStars);
        this.endStars.setAttribute('aria-label', tr(`評級：${snap.runStars}／3 星。滿血三星，六成血或以上兩星。`, `Rating: ${snap.runStars}/3 stars. Full health earns three stars, at least 60% earns two.`));
      }
      this.endWave.textContent = snap.endless ? String(snap.wavesDefended) : `${snap.wave}/${snap.totalWaves}`;
      this.endKills.textContent = String(snap.kills);
      this.endHp.textContent = String(snap.coreHp);
    } else {
      this.screenEnd.classList.remove('open');
    }

    this.renderSocketMenu(snap);

    if (previousScreen && previousScreen !== snap.screen) {
      const focusTarget = previewing ? this.btnDeploy : playing ? this.btnPause : snap.screen === 'title' ? this.btnStartGame : this.btnRestart;
      focusTarget.focus({ preventScroll: true });
    }
  }

  public updateAnchoredMenuPosition(): void {
    if (!this.lastSnap || this.lastSnap.selectedSocketId === null || this.lastSnap.screen !== 'playing') {
      return;
    }
    const isNarrow = window.innerWidth <= 640;
    this.socketMenu.classList.toggle('mobile-dock', isNarrow);
    if (isNarrow) return;

    const sock = this.game.stageConfig.sockets[this.lastSnap.selectedSocketId];
    if (!sock) return;

    const pt = new THREE.Vector3(sock.x, sock.y + 1.0, sock.z);
    pt.project(this.camera);
    const sx = (pt.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-pt.y * 0.5 + 0.5) * window.innerHeight;

    const menuW = this.socketMenu.offsetWidth || 336;
    const menuH = Math.min(this.socketMenu.offsetHeight || 340, window.innerHeight - 96);

    let left = sx + 22;
    if (left + menuW > window.innerWidth - 14) {
      left = sx - menuW - 22;
    }
    left = Math.max(12, Math.min(window.innerWidth - menuW - 12, left));

    let top = sy - menuH * 0.45;
    top = Math.max(72, Math.min(window.innerHeight - menuH - 14, top));

    this.socketMenu.style.left = `${Math.round(left)}px`;
    this.socketMenu.style.top = `${Math.round(top)}px`;
  }

  private refreshTowerReadouts(t: NonNullable<ReturnType<GameController['getTowerAt']>>): void {
    if (!this.towerStatsLine) return;
    const stats = this.game.getTowerStats(t);
    const bits = [
      t.towerId === 'bell' ? tr(`鳴鐘 ${stats.attacksPerSecond.toFixed(2)}/秒`, `Chimes ${stats.attacksPerSecond.toFixed(2)}/s`)
        : tr(`攻速 ${stats.attacksPerSecond.toFixed(2)}/秒`, `Rate ${stats.attacksPerSecond.toFixed(2)}/s`),
      `DPS ${stats.dps.toFixed(1)}`,
      tr(`累計傷害 ${Math.round(stats.damage)}`, `Damage dealt ${Math.round(stats.damage)}`),
    ];
    const out = bits.join(' · ');
    if (this.towerStatsLine.textContent !== out) this.towerStatsLine.textContent = out;
  }

  private renderSocketMenu(snap: HudSnapshot): void {
    if (snap.screen !== 'playing' || snap.selectedSocketId === null || this.guideModalOpen || this.stageModalOpen) {
      this.socketMenu.classList.remove('open');
      this.lastMenuKey = '';
      return;
    }

    const socketId = snap.selectedSocketId;
    const built = this.game.getTowerAt(socketId);
    const buffed = Boolean(built && built.bellBuffTimer > 0);
    const key = `${snap.stageId}|${socketId}|${built ? `${built.towerId}_${built.level}_${built.evolution ?? ""}_${buffed ? 1 : 0}` : 'empty'}|${snap.gold}`;
    if (key === this.lastMenuKey && this.socketMenu.classList.contains('open')) {
      if (built) this.refreshTowerReadouts(built);
      this.updateAnchoredMenuPosition();
      return;
    }
    this.lastMenuKey = key;

    const sockDef = this.game.stageConfig.sockets[socketId];
    if (!sockDef) {
      this.socketMenu.classList.remove('open');
      return;
    }
    this.socketMenu.innerHTML = '';
    this.towerStatsLine = undefined;

    const header = document.createElement('div');
    header.className = 'menu-header';
    const title = document.createElement('div');
    title.className = 'menu-title';
    title.textContent = built
      ? `${built.evolution ? tr(EVOLUTIONS[built.evolution].zh, EVOLUTIONS[built.evolution].en) : localize(TOWERS[built.towerId].tiers[built.level - 1].name)} (Lv.${built.level})`
      : `${localize(sockDef.label)} · ${tr("建造防禦塔","Build a tower")}`;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'menu-close';
    closeBtn.type = 'button';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', tr('關閉塔選單', 'Close tower menu'));
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.selectSocket(null);
    });
    header.append(title, closeBtn);
    this.socketMenu.appendChild(header);

    if (!built) {
      const cards = document.createElement('div');
      cards.className = 'tower-cards';
      TOWER_ORDER.forEach((tId) => {
        const spec = TOWERS[tId];
        const t1 = spec.tiers[0];
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'tower-card';
        const cost = this.game.getBuildPrice(tId);
        card.disabled = snap.gold < cost;
        const statSummary =
          tId === 'bell'
            ? `${tr("範圍","Radius")} ${t1.range} • ${tr("提速","Speed")} +${Math.round((t1.buffRatePct ?? 0.15) * 100)}% • ${tr("持續","Duration")} ${t1.buffDuration}s`
            : tId === 'blade'
              ? `${tr("射程","Range")} ${t1.range} • ${tr("傷害","Damage")} ${t1.damage} • ${tr("破甲","Armor break")} +${Math.round((t1.armorBreak ?? 0.25) * 100)}%`
              : `${localize(spec.shortRole)} • ${tr("射程","Range")} ${t1.range}`;
        card.innerHTML = `
          <div class="tower-card-top">
            <span class="tower-name ${tId}"><span class="tower-symbol">${TOWER_PICTOGRAMS[tId]}</span>${localize(spec.title)}</span>
            <span class="tower-counter">${localize(spec.counterTag)}</span>
            <span class="tower-cost">${cost} ${tr("金","gold")}</span>
          </div>
          <div class="tower-desc">${statSummary}</div>
          <div class="tower-desc">${localize(t1.desc)}</div>
          ${cost > t1.cost ? `<div class="tower-desc">${tr(`重複鳴鐘費 +${cost-t1.cost}（拆塔唔退）`, `Extra chime +${cost-t1.cost} (non-refundable)`)}</div>` : ''}
        `;
        card.addEventListener('mouseenter', () => this.game.previewTowerRange(socketId, tId));
        card.addEventListener('focus', () => this.game.previewTowerRange(socketId, tId));
        card.addEventListener('click', (e) => {
          e.stopPropagation();
          this.game.buildTower(socketId, tId);
        });
        cards.appendChild(card);
      });
      this.socketMenu.appendChild(cards);
    } else {
      const spec = TOWERS[built.towerId];
      const curTier = this.game.getTowerTier(built);
      const choices = !built.evolution && built.level === 3 ? evolutionChoices(built.towerId) : [];
      const nextTier = built.level < 3 ? spec.tiers[built.level as 1 | 2] : null;
      const refund = Math.round(built.investedGold * SELL_REFUND_RATE);

      const statsBox = document.createElement('div');
      statsBox.className = 'upgrade-stats';
      statsBox.innerHTML = `
        <div>${tr("目前性能：","Current stats: ")}${formatTierStatsLine(built.towerId, curTier)}</div>
        ${buffed ? `<div style="margin-top:3px;color:#fcd34d;font-weight:700">🔔 ${tr(`鳴鐘鼓舞：攻速 +${Math.round(built.bellBuffPct * 100)}%`,`Bell buff: +${Math.round(built.bellBuffPct * 100)}% attack speed`)}</div>` : ''}
        <div style="margin-top:4px;color:#e2e8f0">${
          nextTier
            ? tr(`下階「${localize(nextTier.name)}」：${localize(nextTier.desc)}`, `Next tier: ${localize(nextTier.name)}. ${localize(nextTier.desc)}`)
            : built.evolution ? tr(EVOLUTIONS[built.evolution].tipZh, EVOLUTIONS[built.evolution].tipEn)
              : choices.length ? tr('揀一款專精', 'Choose one evolution') : tr("已達滿級","Max tier")
        }</div>
      `;
      this.socketMenu.appendChild(statsBox);
      this.towerStatsLine = document.createElement('div');
      this.towerStatsLine.className = 'tower-live-stats';
      this.towerStatsLine.title = tr('DPS 係單一目標基礎直接傷害；累計會計實際傷害，包括爆炸同毒傷。','DPS estimates base direct damage to one target; total counts actual damage, including splash and poison.');
      this.socketMenu.appendChild(this.towerStatsLine);
      this.refreshTowerReadouts(built);
      if (built.towerId !== 'bell' && built.towerId !== 'blade' && (built.towerId !== 'frost' || built.evolution === 'icebind')) {
        const label = document.createElement('label');
        label.className = 'tower-target-mode';
        label.htmlFor = 'tower-target-mode';
        label.append(tr('優先目標', 'Aim first'));
        const select = document.createElement('select');
        select.id = 'tower-target-mode';
        const labels: Record<TargetMode, string> = {
          front: tr('最前','Front'), health: tr('最高血','Highest HP'),
          fast: tr('最快','Fastest'), shield: tr('破盾','Shielded'), auto: tr('專精自動','Specialist auto'),
        };
        if (built.towerId === 'solar' || built.towerId === 'arcane') select.add(new Option(labels.auto, 'auto'));
        for (const mode of TARGET_MODES) select.add(new Option(labels[mode], mode));
        select.value = built.targetMode;
        select.title = tr('破盾會先瞄準未破甲嘅盾兵；唔會改變塔嘅傷害。', 'Shielded prioritizes intact armor; it does not change the tower’s damage.');
        select.addEventListener('change', () => this.game.setTargetMode(socketId, select.value as TargetMode));
        label.append(select);
        this.socketMenu.appendChild(label);
      }
      if (choices.length) {
        const options = document.createElement('div');
        options.className = 'tower-cards evolution-choices';
        for (const choice of choices) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tower-card';
          btn.dataset.evolution = choice.id;
          btn.disabled = snap.gold < choice.cost;
          btn.innerHTML = `<div class="tower-card-top"><span class="tower-name">${tr(choice.zh, choice.en)}</span><span class="tower-cost">${choice.cost} ${tr('金','gold')}</span></div><div class="tower-desc">${tr(choice.tipZh,choice.tipEn)}</div>`;
          btn.addEventListener('click', e => {
            e.stopPropagation();
            this.game.evolveTower(socketId, choice.id);
          });
          options.appendChild(btn);
        }
        this.socketMenu.appendChild(options);
      }

      const actions = document.createElement('div');
      actions.className = 'menu-actions';

      const upgBtn = document.createElement('button');
      upgBtn.type = 'button';
      upgBtn.className = 'btn btn-primary';
      if (nextTier) {
        upgBtn.disabled = snap.gold < nextTier.cost;
        upgBtn.textContent = tr(`升級 (${nextTier.cost} 金)`, `Upgrade (${nextTier.cost} gold)`);
        upgBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.game.upgradeTower(socketId);
        });
      } else {
        upgBtn.disabled = true;
        upgBtn.textContent = tr("已達滿級","Max tier");
      }

      const sellBtn = document.createElement('button');
      sellBtn.type = 'button';
      sellBtn.className = 'btn btn-sell';
      sellBtn.textContent = tr(`拆賣 +${refund}`, `Sell +${refund}`);
      sellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.game.sellTower(socketId);
      });

      if (nextTier || (!choices.length && !built.evolution)) actions.appendChild(upgBtn);
      actions.appendChild(sellBtn);
      this.socketMenu.appendChild(actions);
    }

    this.socketMenu.classList.add('open');
    this.updateAnchoredMenuPosition();
  }
}
