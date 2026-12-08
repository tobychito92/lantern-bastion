import * as THREE from 'three';
import { FIRST_WAVE_SECONDS, INTERMISSION_SECONDS, WaveClock } from './waveClock';
import { getApproachPreview } from './waveRoutes';
import { WaveRouteVisual } from './waveRouteVisual';
import { makeEndlessWave, readEndlessBest, storeEndlessBest } from './endless';
import { EVOLUTIONS, EvolutionId } from './evolutions';
import { TARGET_MODES, BEACON_SECONDS, BEACON_COOLDOWN, BEACON_RATE, assessStars, bellSurcharge, compareTargets, earlyWaveGold, nextBattleSpeed, readStageStars, storeStageStars } from './combatRules';
import type { BattleSpeed, StageStars, TargetMode } from './combatRules';
import {
  ENEMIES,
  SELL_REFUND_RATE,
  STAGE_ORDER,
  TOWER_ORDER,
  STAGES,
  TOWERS,
} from './config';
import { GameAssets, instantiateModel, ModelKey } from './assets';
import { AudioSystem } from './audio';
import { createDioramaWorld, StageWorld } from './world';
import { createMirrorLakeWorld } from './lakeWorld';
import { createPlumPassWorld, PlumPassWorld } from './plumPassWorld';
import { createCampaignWorld } from './campaignWorld';
import { makeCampaignTower, makeCampaignEnemy, makeCampaignBoss } from './campaignModels';
import {
  BossPhase,
  CompletedStagesMap,
  DebugEnemyInfo,
  DebugTowerInfo,
  EnemyRole,
  GameScreen,
  HudSnapshot,
  LaneId,
  StageConfig,
  StageId,
  TowerId,
  TowerTierSpec,
} from './types';

interface BuiltTower {
  socketId: number;
  evolution?: EvolutionId;
  targetMode: TargetMode;
  damageDone: { value: number };
  evolutionMark?: THREE.Group;
  evolutionStats?: TowerTierSpec;
  towerId: TowerId;
  level: 1 | 2 | 3;
  investedGold: number;
  model: THREE.Group;
  turretPivot: THREE.Object3D | null;
  frostCore: THREE.Object3D | null;
  frostCoreBaseY: number;
  frostRing: THREE.Object3D | null;
  frostRing2: THREE.Object3D | null;
  thunderOrb: THREE.Object3D | null;
  thunderOrbBaseY: number;
  thunderRing: THREE.Object3D | null;
  bladeRotor: THREE.Object3D | null;
  bladeRotor2: THREE.Object3D | null;
  sideGears: THREE.Object3D[];
  bladeSurgeTimer: number;
  bellPivot: THREE.Object3D | null;
  strikerPivot: THREE.Object3D | null;
  bellSwingTimer: number;
  bellBuffTimer: number;
  bellBuffPct: number;
  bellBuffRing: THREE.Mesh | null;
  cooldownTimer: number;
  chillTimer: number;
  campaignRotor: THREE.Object3D | null;
  aimYaw: number;
}

interface ActiveEnemy {
  id: number;
  role: EnemyRole;
  lane: LaneId;
  hp: number;
  maxHp: number;
  progress: number; // 0..1 along lane path
  moveSpeed: number;
  pos: THREE.Vector3;
  tan: THREE.Vector3;
  prevTan: THREE.Vector3;
  accumTurnAngle: number;
  model: THREE.Group;
  torso: THREE.Object3D | null;
  leftLeg: THREE.Object3D | null;
  rightLeg: THREE.Object3D | null;
  leftArm: THREE.Object3D | null;
  rightArm: THREE.Object3D | null;
  capePivot: THREE.Object3D | null;
  pennantPivot: THREE.Object3D | null;
  hpBarGroup: THREE.Group;
  hpFill: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
  armorBreakRing: THREE.Mesh;
  slowTimer: number;
  slowPct: number;
  frostVulnTimer: number;
  frostVulnPct: number;
  armorBreakTimer: number;
  armorBreakPct: number;
  stunTimer: number;
  hitFlashTimer: number;
  // Mirror Shieldguard state
  shieldPivot: THREE.Object3D | null;
  shieldPivotBaseY: number;
  shieldOpenRing: THREE.Mesh | null;
  shieldState: 'braced' | 'open';
  shieldTimer: number;
  shieldAnimAngle: number;
  // Mist-Feather Beast state
  headPivot: THREE.Object3D | null;
  tailPivot: THREE.Object3D | null;
  frontLeftLeg: THREE.Object3D | null;
  frontRightLeg: THREE.Object3D | null;
  backLeftLeg: THREE.Object3D | null;
  backRightLeg: THREE.Object3D | null;
  beastSprintRing: THREE.Mesh | null;
  sprintState: 'normal' | 'telegraph' | 'sprint';
  sprintTimer: number;
  turnCooldown: number;
  // Boss / Gate Warden state
  plumePivot: THREE.Object3D | null;
  weaponPivot: THREE.Object3D | null;
  bossPhase: BossPhase;
  bossPhaseTimer: number;
  bossShieldMesh: THREE.Mesh | null;
  bossAuraMesh: THREE.Mesh | null;
  walkPhase: number;
  underground: boolean;
  specialAge: number;
  specialPulse: number;
  silenceTimer: number;
  poisonTimer: number;
  poisonTick: number;
  poisonDps: number;
  poisonCredit?: BuiltTower['damageDone'];
  chargeTimer: number;
  bossSummons: number;
  leftWing:THREE.Object3D|null;
  rightWing:THREE.Object3D|null;
}

interface ArrowProjectile {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  targetId: number;
  lastTargetPos: THREE.Vector3;
  damage: number;
  armorBreak: number;
  armorBreakDuration: number;
  speed: number;
  fromArrow: boolean;
  credit: BuiltTower['damageDone'];
}

interface MortarShot {
  mesh: THREE.Mesh<THREE.SphereGeometry,THREE.MeshBasicMaterial>;
  origin: THREE.Vector3;
  destination: THREE.Vector3;
  credit: BuiltTower['damageDone'];
  damage: number;
  radius: number;
  age: number;
  flight: number;
}
interface BeamVfx {core:THREE.Mesh<THREE.CylinderGeometry,THREE.MeshBasicMaterial>;halo:THREE.Mesh<THREE.CylinderGeometry,THREE.MeshBasicMaterial>;age:number;}
interface PulseRingVfx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  startScale: number;
  endScale: number;
  peakOpacity: number;
}

interface LightningArcVfx {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  age: number;
  maxAge: number;
}

interface SparkVfx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface PendingSpawn {
  role: EnemyRole;
  hpMult: number;
  lane: LaneId;
  spawnAt: number;
}

export class GameController {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private assets: GameAssets;
  private audio: AudioSystem;
  private onHudChange: (snap: HudSnapshot) => void;
  private onVictory: (stageId: StageId) => void;
  private onStageChanged: (stageConfig: StageConfig) => void;
  private onLowFxChanged: (enabled: boolean) => void;

  public stageId: StageId;
  public stageConfig: StageConfig;
  public world: StageWorld;
  public completedStages: CompletedStagesMap;

  public screen: GameScreen = 'title';
  public gold: number;
  public coreHp: number;
  public waveIndex = 0;
  public endless = false;
  public endlessBest = readEndlessBest();
  private endlessWaveCache?: ReturnType<typeof makeEndlessWave>;
  public waveActive = false;
  public paused = false;
  public menuPaused = false;
  public readonly waveClock = new WaveClock();
  public speed: BattleSpeed = 1;
  public beaconRemaining = 0;
  public beaconCooldown = 0;
  public runStars: StageStars = 0;
  public stageStars = readStageStars();
  public lowFx = false;
  public kills = 0;
  public selectedSocketId: number | null = null;
  public elapsed = 0;

  private towers = new Map<number, BuiltTower>();
  private enemies: ActiveEnemy[] = [];
  private nextEnemyId = 1;
  private pendingSpawns: PendingSpawn[] = [];
  private waveElapsed = 0;

  private arrows: ArrowProjectile[] = [];
  private readonly boltGeometry = new THREE.CylinderGeometry(0.035, 0.035, 0.65, 6);
  private readonly boltMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private mortarShots: MortarShot[] = [];
  private campaignBeams:BeamVfx[]=[];
  private pulseVfx: PulseRingVfx[] = [];
  private lightningVfx: LightningArcVfx[] = [];
  private sparks: SparkVfx[] = [];

  private readonly waveRouteVisual: WaveRouteVisual;
  private readonly reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private rangeGroup: THREE.Group;
  private rangeFill: THREE.Mesh;
  private rangeFillMat: THREE.MeshBasicMaterial;
  private rangeOutlineMat: THREE.MeshBasicMaterial;
  private rangeShapes: Record<TowerId, THREE.Group>;
  private upgradeOutline: THREE.Mesh;
  private upgradeOutlineMat: THREE.MeshBasicMaterial;

  private selectedRingGroup: THREE.Group;
  private selectedRingMat: THREE.MeshBasicMaterial;
  private selectedRingInner: THREE.Mesh;
  private selectedRingPips: THREE.Group;

  private coreHitFlash = 0;
  private hudDirty = true;
  private lastHudPush = 0;

  private tmpVec = new THREE.Vector3();
  private tmpTan = new THREE.Vector3();

  constructor(
    scene: THREE.Scene,
    camera: THREE.Camera,
    assets: GameAssets,
    audio: AudioSystem,
    initialStageId: StageId,
    initialCompleted: CompletedStagesMap,
    initialLowFx: boolean,
    onHudChange: (snap: HudSnapshot) => void,
    onVictory: (stageId: StageId) => void,
    onStageChanged: (stageConfig: StageConfig) => void,
    onLowFxChanged: (enabled: boolean) => void
  ) {
    this.scene = scene;
    this.camera = camera;
    this.assets = assets;
    this.audio = audio;
    this.stageId = initialStageId;
    this.stageConfig = STAGES[initialStageId];
    this.completedStages = { ...initialCompleted };
    this.lowFx = initialLowFx;
    this.onHudChange = onHudChange;
    this.onVictory = onVictory;
    this.onStageChanged = onStageChanged;
    this.onLowFxChanged = onLowFxChanged;

    this.gold = this.stageConfig.startingGold;
    this.coreHp = this.stageConfig.maxCoreHp;
    this.world = this.buildWorldForStage(initialStageId);
    this.world.setLowFx(this.lowFx);
    this.waveRouteVisual = new WaveRouteVisual(scene);

    // 3D Ground Range Preview Rings (each tower type gets distinct shape + tint)
    this.rangeGroup = new THREE.Group();
    this.rangeGroup.visible = false;
    this.scene.add(this.rangeGroup);

    this.rangeFillMat = new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rangeFill = new THREE.Mesh(new THREE.CircleGeometry(1, 48), this.rangeFillMat);
    this.rangeFill.rotation.x = -Math.PI / 2;
    this.rangeGroup.add(this.rangeFill);

    this.rangeOutlineMat = new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    this.rangeShapes = Object.fromEntries(TOWER_ORDER.map(id=>[id,this.createTowerRangeShape(id,this.rangeOutlineMat)])) as Record<TowerId,THREE.Group>;
    for (const grp of Object.values(this.rangeShapes)) {
      grp.visible = false;
      this.rangeGroup.add(grp);
    }

    this.upgradeOutlineMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.upgradeOutline = new THREE.Mesh(new THREE.RingGeometry(0.97, 1.0, 56), this.upgradeOutlineMat);
    this.upgradeOutline.rotation.x = -Math.PI / 2;
    this.upgradeOutline.position.y = 0.015;
    this.upgradeOutline.visible = false;
    this.rangeGroup.add(this.upgradeOutline);

    // Distinct Selected Tower / Socket Base Ring (both shape + tint)
    this.selectedRingGroup = new THREE.Group();
    this.selectedRingGroup.visible = false;
    this.scene.add(this.selectedRingGroup);

    this.selectedRingMat = new THREE.MeshBasicMaterial({
      color: 0xfcd34d,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.selectedRingInner = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.02, 8), this.selectedRingMat);
    this.selectedRingInner.rotation.x = -Math.PI / 2;
    this.selectedRingGroup.add(this.selectedRingInner);

    this.selectedRingPips = new THREE.Group();
    const pipShape = new THREE.Shape();
    pipShape.moveTo(0, 0.22);
    pipShape.lineTo(0.14, 0);
    pipShape.lineTo(0, -0.14);
    pipShape.lineTo(-0.14, 0);
    pipShape.closePath();
    const pipGeo = new THREE.ShapeGeometry(pipShape);
    pipGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const pip = new THREE.Mesh(pipGeo, this.selectedRingMat);
      pip.position.set(Math.sin(ang) * 1.15, 0.01, Math.cos(ang) * 1.15);
      pip.rotation.y = ang;
      this.selectedRingPips.add(pip);
    }
    this.selectedRingGroup.add(this.selectedRingPips);

    this.syncActiveLanesVisual();
  }

  private createTowerRangeShape(towerId: TowerId, mat: THREE.MeshBasicMaterial): THREE.Group {
    const g = new THREE.Group();
    g.position.y = 0.012;

    if (towerId === 'arrow') {
      // Circle + 8 outward arrowhead triangles
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.955, 1.0, 56), mat);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      const tri = new THREE.Shape();
      tri.moveTo(-0.045, 0.99);
      tri.lineTo(0.045, 0.99);
      tri.lineTo(0, 1.08);
      tri.closePath();
      const triGeo = new THREE.ShapeGeometry(tri);
      triGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(triGeo, mat);
        m.rotation.y = (i * Math.PI) / 4;
        g.add(m);
      }
    } else if (towerId === 'frost') {
      // 6-sided hexagonal frost ring + 6 snowflake diamond pips
      const hex = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 6), mat);
      hex.rotation.x = -Math.PI / 2;
      g.add(hex);
      const hexInner = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.89, 6), mat);
      hexInner.rotation.x = -Math.PI / 2;
      g.add(hexInner);
      const dia = new THREE.Shape();
      dia.moveTo(0, 0.98);
      dia.lineTo(0.045, 1.04);
      dia.lineTo(0, 1.10);
      dia.lineTo(-0.045, 1.04);
      dia.closePath();
      const diaGeo = new THREE.ShapeGeometry(dia);
      diaGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(diaGeo, mat);
        m.rotation.y = (i * Math.PI) / 3;
        g.add(m);
      }
    } else if (towerId === 'thunder') {
      // Overlapping 8-point lightning star octagon + sharp spike tips
      const sq1 = new THREE.Mesh(new THREE.RingGeometry(0.94, 0.99, 4), mat);
      sq1.rotation.x = -Math.PI / 2;
      g.add(sq1);
      const sq2 = new THREE.Mesh(new THREE.RingGeometry(0.94, 0.99, 4), mat);
      sq2.rotation.x = -Math.PI / 2;
      sq2.rotation.z = Math.PI / 4;
      g.add(sq2);
      const spike = new THREE.Shape();
      spike.moveTo(-0.032, 0.96);
      spike.lineTo(0.032, 0.96);
      spike.lineTo(0, 1.11);
      spike.closePath();
      const spikeGeo = new THREE.ShapeGeometry(spike);
      spikeGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(spikeGeo, mat);
        m.rotation.y = (i * Math.PI) / 4;
        g.add(m);
      }
    } else if (towerId === 'blade') {
      // Saw-toothed ring with 8 angled crescent teeth
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.0, 32), mat);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      const tooth = new THREE.Shape();
      tooth.moveTo(-0.06, 0.98);
      tooth.lineTo(0.02, 0.98);
      tooth.lineTo(0.09, 1.09);
      tooth.closePath();
      const toothGeo = new THREE.ShapeGeometry(tooth);
      toothGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(toothGeo, mat);
        m.rotation.y = (i * Math.PI) / 4;
        g.add(m);
      }
    } else {
      // Bell: double concentric harmonic resonance rings + 8 radial chime ticks
      const outer = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 56), mat);
      outer.rotation.x = -Math.PI / 2;
      g.add(outer);
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.84, 0.875, 56), mat);
      inner.rotation.x = -Math.PI / 2;
      g.add(inner);
      const bar = new THREE.Shape();
      bar.moveTo(-0.018, 0.87);
      bar.lineTo(0.018, 0.87);
      bar.lineTo(0.018, 1.04);
      bar.lineTo(-0.018, 1.04);
      bar.closePath();
      const barGeo = new THREE.ShapeGeometry(bar);
      barGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const m = new THREE.Mesh(barGeo, mat);
        m.rotation.y = (i * Math.PI) / 4;
        g.add(m);
      }
    }
    return g;
  }

  private buildWorldForStage(stageId: StageId): StageWorld {
    if (stageId === 'mirror_lake') {
      return createMirrorLakeWorld(this.scene, this.assets);
    }
    if (stageId === 'plum_pass') {
      return createPlumPassWorld(this.scene, this.assets);
    }
    return stageId === 'snow_bastion' ? createDioramaWorld(this.scene, this.assets) :
      createCampaignWorld(this.scene, this.assets, STAGES[stageId]);
  }

  private syncFlankWarningVisual(): void {
    const passWorld = this.world as Partial<PlumPassWorld>;
    if (typeof passWorld.setFlankWarningState !== 'function') return;
    if (this.waveIndex < 2) {
      passWorld.setFlankWarningState('dormant');
    } else if (this.waveIndex === 2 && !this.waveActive) {
      passWorld.setFlankWarningState('imminent');
    } else {
      passWorld.setFlankWarningState('active');
    }
  }

  private currentWave() {
    const waves = this.stageConfig.waves;
    if (!this.endless) return waves[Math.min(this.waveIndex, waves.length - 1)];
    if (this.endlessWaveCache?.wave !== this.waveIndex + 1) this.endlessWaveCache = makeEndlessWave(this.waveIndex);
    return this.endlessWaveCache;
  }

  private routePreview() {
    if (!this.endless) return getApproachPreview(this.stageConfig.waves, this.waveIndex);
    return getApproachPreview([this.currentWave()], 0).map(route => ({ ...route, firstUse: this.waveIndex === 0 }));
  }

  private syncActiveLanesVisual(): void {
    const waveDef = this.currentWave();
    const laneSet = new Set<LaneId>();
    for (const grp of waveDef.groups) {
      laneSet.add(grp.lane ?? 0);
    }
    this.world.setActiveLanes(Array.from(laneSet));
  }

  public getUpcomingApproaches() {
    return this.waveRouteVisual.root.visible
      ? this.routePreview()
      : [];
  }

  private showUpcomingApproaches(): void {
    this.waveRouteVisual.show(this.world, `${this.stageId}:${this.endless}:${this.waveIndex}`, this.routePreview());
  }

  public setLowFx(enabled: boolean): void {
    this.lowFx = enabled;
    this.world.setLowFx(enabled);
    this.onLowFxChanged(enabled);
    this.hudDirty = true;
    this.pushHud(true);
  }

  public toggleLowFx(): boolean {
    this.audio.unlock();
    this.audio.play('ui');
    this.setLowFx(!this.lowFx);
    return this.lowFx;
  }

  public setCompletedStages(completed: CompletedStagesMap): void {
    this.completedStages = Object.fromEntries(STAGE_ORDER.map(id=>[id,Boolean(this.completedStages[id]||completed[id])])) as CompletedStagesMap;
    this.hudDirty = true;
    this.pushHud(true);
  }

  private resetSimulationState(): void {
    for (const t of this.towers.values()) {
      const sock = this.world.sockets[t.socketId];
      if (sock) {
        this.removeTowerEvolution(t);
        sock.root.remove(t.model);
        sock.towerGroup = null;
        sock.runeRing.visible = true;
      }
    }
    this.towers.clear();

    for (const e of this.enemies) {
      this.scene.remove(e.model);
    }
    this.enemies = [];
    this.pendingSpawns = [];
    this.nextEnemyId = 1;

    for (const a of this.arrows) this.scene.remove(a.mesh);
    this.arrows = [];
    for(const shot of this.mortarShots)this.removeMortar(shot);
    this.mortarShots=[];
    for(const beam of this.campaignBeams)this.removeBeam(beam);
    this.campaignBeams=[];

    for (const p of this.pulseVfx) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mat.dispose();
    }
    this.pulseVfx = [];

    for (const l of this.lightningVfx) {
      this.scene.remove(l.line);
      l.line.geometry.dispose();
      l.mat.dispose();
    }
    this.lightningVfx = [];

    for (const s of this.sparks) {
      this.scene.remove(s.mesh);
      s.mesh.geometry.dispose();
      s.mat.dispose();
    }
    this.sparks = [];

    this.gold = this.endless ? 360 : this.stageConfig.startingGold;
    this.coreHp = this.stageConfig.maxCoreHp;
    this.waveIndex = 0;
    this.waveActive = false;
    this.waveElapsed = 0;
    this.waveClock.clear();
    this.paused = false;
    this.speed = 1;
    this.beaconRemaining = 0;
    this.beaconCooldown = 0;
    this.runStars = 0;
    this.kills = 0;
    this.coreHitFlash = 0;
    this.selectedSocketId = null;
    this.hideRangePreview();
    this.waveRouteVisual.hide();
    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
  }

  public selectStage(stageId: StageId, enterPreview = true): void {
    this.audio.play('ui');
    this.endless = false;
    this.resetSimulationState();

    if (this.stageId !== stageId) {
      this.world.dispose();
      this.stageId = stageId;
      this.stageConfig = STAGES[stageId];
      this.world = this.buildWorldForStage(stageId);
      this.world.setLowFx(this.lowFx);
      this.gold = this.stageConfig.startingGold;
      this.coreHp = this.stageConfig.maxCoreHp;
      this.onStageChanged(this.stageConfig);
    }

    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
    this.screen = enterPreview ? 'preview' : 'title';
    this.hudDirty = true;
    this.pushHud(true);
  }

  public startEndless(): void {
    this.audio.unlock();
    this.selectStage('snow_bastion', false);
    this.endless = true;
    this.gold = 360;
    this.screen = 'preview';
    this.hudDirty = true;
    this.pushHud(true);
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.play('ui');
    if (this.screen === 'title') {
      this.screen = 'preview';
      this.hudDirty = true;
      this.pushHud(true);
    }
  }

  public restart(): void {
    this.audio.unlock();
    this.audio.play('ui');
    this.resetSimulationState();
    this.screen = 'preview';
    this.hudDirty = true;
    this.pushHud(true);
  }

  public deploy(): void {
    if (this.screen !== 'preview') return;
    this.audio.unlock();
    this.audio.play('ui');
    this.screen = 'playing';
    this.waveClock.prepare(FIRST_WAVE_SECONDS);
    this.showUpcomingApproaches();
    this.pushHud(true);
  }

  public returnToTitle(): void {
    if (this.screen !== 'preview') return;
    this.endless = false;
    this.gold = this.stageConfig.startingGold;
    this.screen = 'title';
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.audio.unlock();
    this.audio.play('ui');
    this.paused = !this.paused;
    this.hudDirty = true;
    this.pushHud(true);
  }

  public toggleSpeed(): void {
    this.audio.unlock();
    this.audio.play('ui');
    this.speed = nextBattleSpeed(this.speed);
    this.hudDirty = true;
    this.pushHud(true);
  }

  public selectSocket(socketId: number | null): void {
    if (this.screen !== 'playing') return;
    this.selectedSocketId = socketId;
    if (socketId === null) {
      this.hideRangePreview();
    } else {
      const built = this.towers.get(socketId);
      if (built) {
        const tierSpec = this.getTowerTier(built);
        const nextSpec = built.level < 3 ? TOWERS[built.towerId].tiers[built.level as 1 | 2] : undefined;
        this.showRangePreview(
          socketId,
          tierSpec.range,
          built.evolution ? `#${EVOLUTIONS[built.evolution].color.toString(16)}` : TOWERS[built.towerId].accentColor,
          nextSpec?.range,
          built.towerId,
          true
        );
      } else {
        this.showRangePreview(socketId, TOWERS.arrow.tiers[0].range, TOWERS.arrow.accentColor, undefined, 'arrow', true);
      }
    }
    this.hudDirty = true;
    this.pushHud(true);
  }

  public previewTowerRange(socketId: number, towerId: TowerId): void {
    const spec = TOWERS[towerId];
    const isSelected = this.selectedSocketId === socketId;
    this.showRangePreview(socketId, spec.tiers[0].range, spec.accentColor, undefined, towerId, isSelected);
  }

  public showRangePreview(
    socketId: number,
    radius: number,
    colorHex: string,
    upgradeRadius?: number,
    towerId: TowerId = 'arrow',
    showSelectedRing = false
  ): void {
    const sock = this.stageConfig.sockets[socketId];
    const sockVisual = this.world.sockets[socketId];
    if (!sock || !sockVisual) return;
    this.rangeGroup.position.set(sock.x, sockVisual.rangePreviewY, sock.z);
    this.rangeFill.scale.setScalar(radius);

    for (const [id, grp] of Object.entries(this.rangeShapes) as [TowerId, THREE.Group][]) {
      grp.visible = id === towerId;
      if (grp.visible) {
        grp.scale.setScalar(radius);
      }
    }

    const col = new THREE.Color(colorHex);
    this.rangeFillMat.color.copy(col);
    this.rangeOutlineMat.color.copy(col);

    if (upgradeRadius && upgradeRadius > radius) {
      this.upgradeOutline.visible = true;
      this.upgradeOutline.scale.setScalar(upgradeRadius);
    } else {
      this.upgradeOutline.visible = false;
    }
    this.rangeGroup.visible = true;

    if (showSelectedRing || this.selectedSocketId === socketId) {
      this.selectedRingGroup.position.set(sock.x, sockVisual.rangePreviewY + 0.015, sock.z);
      const built = this.towers.get(socketId);
      const selCol = built ? new THREE.Color(TOWERS[built.towerId].accentColor) : col;
      this.selectedRingMat.color.copy(selCol);
      this.selectedRingGroup.visible = true;
    } else {
      this.selectedRingGroup.visible = false;
    }
  }

  public hideRangePreview(): void {
    this.rangeGroup.visible = false;
    this.selectedRingGroup.visible = false;
  }

  public getBuildPrice(towerId: TowerId): number {
    const moreBells = towerId === 'bell' ? bellSurcharge([...this.towers.values()].filter(t => t.towerId === 'bell').length) : 0;
    return TOWERS[towerId].tiers[0].cost + moreBells;
  }

  public setTargetMode(socketId: number, mode: TargetMode): boolean {
    const t = this.towers.get(socketId);
    if (this.screen !== 'playing' || !t || t.towerId === 'bell' || (mode === 'auto' ? t.towerId !== 'solar' && t.towerId !== 'arcane' : !TARGET_MODES.includes(mode))) return false;
    t.targetMode = mode;
    this.pushHud(true);
    return true;
  }

  private towerRateScale(t: BuiltTower): number {
    const bell = t.towerId !== 'bell' && t.bellBuffTimer > 0 ? t.bellBuffPct : 0;
    const beacon = t.towerId !== 'bell' && this.beaconRemaining > 0 ? BEACON_RATE : 0;
    return (t.chillTimer > 0 ? .75 : 1) * (1 + Math.max(bell, beacon));
  }

  public getTowerStats(t: BuiltTower): { dps: number; attacksPerSecond: number; damage: number } {
    const spec = this.getTowerTier(t);
    const attacksPerSecond = this.towerRateScale(t) / spec.cooldown;
    return { dps: spec.damage * attacksPerSecond, attacksPerSecond, damage: t.damageDone.value };
  }

  public callWaveEarly(): boolean {
    if (this.waveClock.remaining <= 0 || this.screen !== 'playing' || this.paused || this.menuPaused || this.waveActive) return false;
    const reward = earlyWaveGold(this.waveClock.remaining);
    // Same validation and wave build as the automatic path, but only this action awards the bonus.
    const before = this.gold;
    this.gold += reward;
    if (this.startWave()) return true;
    this.gold = before;
    return false;
  }

  public lightBeacon(): boolean {
    if (this.screen !== 'playing' || !this.waveActive || this.paused || this.menuPaused || this.beaconCooldown > 0) return false;
    this.beaconRemaining = BEACON_SECONDS;
    this.beaconCooldown = BEACON_COOLDOWN;
    this.audio.unlock();
    this.audio.play('bell');
    const p = this.stageConfig.corePos;
    this.spawnPulseRing(p.x, p.y+.18, p.z, 12, 0xffbb74, 1.1, .8);
    this.pushHud(true);
    return true;
  }

  public getTowerAt(socketId: number): BuiltTower | undefined {
    return this.towers.get(socketId);
  }

  public buildTower(socketId: number, towerId: TowerId): boolean {
    if (this.screen !== 'playing') return false;
    if (this.towers.has(socketId)) return false;
    const sock = this.world.sockets[socketId];
    if (!sock) return false;

    const spec = TOWERS[towerId];
    const tier1 = spec.tiers[0];
    const price = this.getBuildPrice(towerId);
    if (this.gold < price) return false;

    this.audio.unlock();
    this.gold -= price;
    // The placement premium is spent, not invested into resale value.
    const model = this.spawnTowerModel(socketId, towerId, 1, tier1.cost);
    this.spawnBuildBurst(sock.root.position, spec.accentColor);
    this.audio.play('build');
    this.showRangePreview(
      socketId,
      tier1.range,
      spec.accentColor,
      spec.tiers[1].range,
      towerId,
      this.selectedSocketId === socketId
    );
    this.hudDirty = true;
    this.pushHud(true);
    return Boolean(model);
  }

  public upgradeTower(socketId: number): boolean {
    if (this.screen !== 'playing') return false;
    const existing = this.towers.get(socketId);
    if (!existing || existing.level >= 3) return false;

    const nextLevel = (existing.level + 1) as 2 | 3;
    const spec = TOWERS[existing.towerId];
    const nextTier = spec.tiers[nextLevel - 1];
    if (this.gold < nextTier.cost) return false;

    this.audio.unlock();
    this.gold -= nextTier.cost;
    const totalInvested = existing.investedGold + nextTier.cost;
    const prevBuffTimer = existing.bellBuffTimer;
    const prevBuffPct = existing.bellBuffPct;
    const sock = this.world.sockets[socketId];
    sock.root.remove(existing.model);

    const upgraded = this.spawnTowerModel(socketId, existing.towerId, nextLevel, totalInvested);
    upgraded.targetMode = existing.targetMode;
    upgraded.damageDone = existing.damageDone;
    if (upgraded.towerId !== 'bell') {
      upgraded.bellBuffTimer = prevBuffTimer;
      upgraded.bellBuffPct = prevBuffPct;
    }
    this.spawnBuildBurst(sock.root.position, spec.accentColor);
    this.audio.play('build');
    const afterNext = nextLevel < 3 ? spec.tiers[nextLevel as 1 | 2] : undefined;
    this.showRangePreview(
      socketId,
      nextTier.range,
      spec.accentColor,
      afterNext?.range,
      existing.towerId,
      this.selectedSocketId === socketId
    );
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }

  public getTowerTier(tower: BuiltTower): TowerTierSpec {
    return tower.evolutionStats ?? TOWERS[tower.towerId].tiers[tower.level - 1];
  }

  public evolveTower(socketId: number, id: EvolutionId): boolean {
    const existing = this.towers.get(socketId);
    const entry = Object.prototype.hasOwnProperty.call(EVOLUTIONS, id) ? EVOLUTIONS[id] : undefined;
    if (this.screen !== 'playing' || !existing || existing.level !== 3 || existing.evolution ||
        !entry || entry.tower !== existing.towerId || this.gold < entry.cost) return false;
    this.gold -= entry.cost;
    existing.investedGold += entry.cost;
    existing.evolution = id;
    existing.evolutionStats = { ...TOWERS[existing.towerId].tiers[2], ...entry.stats };
    const mark = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: entry.color, toneMapped: false });
    const band = new THREE.Mesh(new THREE.TorusGeometry(.81, .04, 6, 32), mat);
    band.rotation.x = Math.PI * .5;
    mark.add(band);
    const split = Object.values(EVOLUTIONS).filter(option => option.tower === existing.towerId);
    const tips = id === 'icebind' ? 4 : id === 'brittle' ? 5 : id === split[0].id ? 2 : 3;
    for(let i=0;i<tips;i++){
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(.115), mat);
      jewel.position.set(Math.cos(i * 2 * Math.PI / tips) * .81, .04, Math.sin(i * 2 * Math.PI / tips) * .81);
      mark.add(jewel);
    }
    mark.position.y = existing.towerId === 'arrow' ? 2.33 : 1.94;
    existing.model.add(mark);
    existing.evolutionMark = mark;
    this.audio.unlock();
    this.audio.play('build');
    this.spawnBuildBurst(this.world.sockets[socketId].root.position, '#' + entry.color.toString(16));
    this.showRangePreview(socketId, existing.evolutionStats.range, '#' + entry.color.toString(16), undefined,
      existing.towerId, this.selectedSocketId === socketId);
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }

  private removeTowerEvolution(tower: BuiltTower): void {
    if (!tower.evolutionMark) return;
    const materials = new Set<THREE.Material>();
    tower.evolutionMark.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        materials.add(obj.material);
      }
    });
    materials.forEach(material => material.dispose());
    tower.model.remove(tower.evolutionMark);
    tower.evolutionMark = undefined;
  }

  public sellTower(socketId: number): boolean {
    if (this.screen !== 'playing') return false;
    const existing = this.towers.get(socketId);
    if (!existing) return false;

    this.audio.unlock();
    this.removeTowerEvolution(existing);
    const refund = Math.round(existing.investedGold * SELL_REFUND_RATE);
    this.gold += refund;
    const sock = this.world.sockets[socketId];
    sock.root.remove(existing.model);
    sock.towerGroup = null;
    sock.runeRing.visible = true;
    this.towers.delete(socketId);

    this.audio.play('sell');
    if (this.selectedSocketId === socketId) {
      this.selectedSocketId = null;
      this.hideRangePreview();
    }
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }

  private spawnTowerModel(
    socketId: number,
    towerId: TowerId,
    level: 1 | 2 | 3,
    investedGold: number
  ): BuiltTower {
    const sock = this.world.sockets[socketId];
    const key = `tower_${towerId}_${level}` as ModelKey;
    const model = makeCampaignTower(towerId,level) ?? instantiateModel(this.assets, key, 1.0);
    model.position.y = sock.towerMountY;
    sock.root.add(model);
    sock.towerGroup = model;
    sock.runeRing.visible = false;

    const turretPivot = model.getObjectByName('TurretPivot') ?? null;
    const frostCore = model.getObjectByName('FrostCore') ?? null;
    const frostRing = model.getObjectByName('FrostRing') ?? null;
    const frostRing2 = model.getObjectByName('FrostRing2') ?? null;
    const thunderOrb = model.getObjectByName('ThunderOrb') ?? null;
    const thunderRing = model.getObjectByName('ThunderRing') ?? null;
    const bladeRotor = model.getObjectByName('BladeRotor') ?? null;
    const bladeRotor2 = model.getObjectByName('BladeRotor2') ?? null;
    const bellPivot = model.getObjectByName('BellPivot') ?? null;
    const strikerPivot = model.getObjectByName('StrikerPivot') ?? null;

    const sideGears: THREE.Object3D[] = [];
    model.traverse((o) => {
      if (o.name.startsWith('side_gear_')) {
        sideGears.push(o);
      }
    });

    let bellBuffRing: THREE.Mesh | null = null;
    if (towerId !== 'bell') {
      bellBuffRing = new THREE.Mesh(
        new THREE.RingGeometry(0.72, 0.86, 28),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      bellBuffRing.rotation.x = -Math.PI / 2;
      bellBuffRing.position.y = 0.04;
      bellBuffRing.visible = false;
      model.add(bellBuffRing);
    }

    const built: BuiltTower = {
      socketId,
      towerId,
      level,
      investedGold,
      model,
      turretPivot,
      frostCore,
      frostCoreBaseY: frostCore ? frostCore.position.y : 0,
      frostRing,
      frostRing2,
      thunderOrb,
      thunderOrbBaseY: thunderOrb ? thunderOrb.position.y : 0,
      thunderRing,
      bladeRotor,
      bladeRotor2,
      sideGears,
      bladeSurgeTimer: 0,
      bellPivot,
      strikerPivot,
      bellSwingTimer: 0,
      bellBuffTimer: 0,
      bellBuffPct: 0,
      bellBuffRing,
      cooldownTimer: towerId === 'bell' ? 0.2 : 0.15,
      chillTimer: 0,
      campaignRotor: model.getObjectByName('CampaignRotor') ?? null,
      aimYaw: 0,
      targetMode: towerId === 'solar' || towerId === 'arcane' ? 'auto' : 'front',
      damageDone: { value: 0 },
    };
    this.towers.set(socketId, built);
    return built;
  }

  public startWave(): boolean {
    if (this.screen !== 'playing' || this.paused || this.menuPaused) return false;
    const waves = this.stageConfig.waves;
    if (this.waveActive || (!this.endless && this.waveIndex >= waves.length)) return false;

    this.audio.unlock();
    this.audio.play('wave');
    const waveDef = this.currentWave();
    this.pendingSpawns = [];
    this.waveElapsed = 0;

    let cursor = 0;
    for (const grp of waveDef.groups) {
      let t = grp.startAt !== undefined ? grp.startAt : cursor + grp.delayBefore;
      for (let i = 0; i < grp.count; i++) {
        this.pendingSpawns.push({
          role: grp.role,
          hpMult: grp.hpMult,
          lane: grp.lane ?? 0,
          spawnAt: t,
        });
        t += grp.interval;
      }
      if (grp.startAt === undefined) {
        cursor = t;
      }
    }
    this.pendingSpawns.sort((a, b) => a.spawnAt - b.spawnAt);

    this.waveActive = true;
    this.waveRouteVisual.hide();
    this.waveClock.clear();
    this.syncFlankWarningVisual();
    this.syncActiveLanesVisual();
    this.hudDirty = true;
    this.pushHud(true);
    return true;
  }

  public step(rawDt: number): void {
    const dtVisual = Math.min(rawDt, 0.05);
    this.elapsed += dtVisual;
    this.world.update(dtVisual, this.elapsed);
    this.waveRouteVisual.update(this.elapsed, this.lowFx || this.reduceMotion.matches);

    if (this.selectedRingGroup.visible) {
      this.selectedRingPips.rotation.y = this.elapsed * 0.9;
      const pulse = 1.0 + Math.sin(this.elapsed * 4.2) * 0.04;
      this.selectedRingInner.scale.setScalar(pulse);
    }

    // Core hit glow decay
    if (this.coreHitFlash > 0) {
      this.coreHitFlash = Math.max(0, this.coreHitFlash - dtVisual * 2.5);
      this.world.corePointLight.color.setHex(this.coreHitFlash > 0.1 ? 0xff4d4d : 0xffad42);
    }

    // Billboard enemy HP bars toward camera
    for (const e of this.enemies) {
      e.hpBarGroup.quaternion.copy(this.camera.quaternion);
    }

    if (this.screen !== 'playing' || this.paused || this.menuPaused || document.hidden) {
      this.updateAmbientTowerIdles(dtVisual);
      return;
    }

    if (!this.waveActive && this.waveClock.advance(rawDt)) this.startWave();

    const simDt = dtVisual * this.speed;
    const subSteps = this.speed;
    const stepDt = simDt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.stepSimulation(stepDt);
      if (this.screen !== 'playing') break;
    }

    this.updateVfx(simDt);
    this.pushHud(false);
  }

  private updateAmbientTowerIdles(dt: number): void {
    for (const t of this.towers.values()) {
      if(t.campaignRotor && t.towerId!=='mortar' && t.towerId!=='solar')t.campaignRotor.rotation.y+=dt*(t.towerId==='wind'?4.8:1.1);
      if (t.frostCore) {
        t.frostCore.position.y = t.frostCoreBaseY + Math.sin(this.elapsed * 2.5 + t.socketId) * 0.08;
        t.frostCore.rotation.y += dt * 0.8;
      }
      if (t.frostRing) t.frostRing.rotation.z += dt * 1.1;
      if (t.frostRing2) t.frostRing2.rotation.z -= dt * 1.4;
      if (t.thunderOrb) {
        t.thunderOrb.position.y = t.thunderOrbBaseY + Math.sin(this.elapsed * 3.4 + t.socketId) * 0.07;
        t.thunderOrb.rotation.y += dt * 1.8;
      }
      if (t.thunderRing) t.thunderRing.rotation.z += dt * 1.6;

      // Whirling blade rotor continuous mechanical spin + surge burst on hit
      if (t.bladeSurgeTimer > 0) {
        t.bladeSurgeTimer = Math.max(0, t.bladeSurgeTimer - dt);
      }
      const bladeSpin = t.bladeSurgeTimer > 0 ? 11.5 : 2.8;
      if (t.bladeRotor) t.bladeRotor.rotation.y += dt * bladeSpin;
      if (t.bladeRotor2) t.bladeRotor2.rotation.y -= dt * (bladeSpin * 1.25);
      for (const gear of t.sideGears) {
        gear.rotation.z += dt * (bladeSpin * 0.9);
      }

      // Chime gantry striker & bell sway animation
      if (t.bellSwingTimer > 0) {
        t.bellSwingTimer = Math.max(0, t.bellSwingTimer - dt);
        const u = 1.0 - t.bellSwingTimer; // 0 -> 1 over 1.0s
        if (t.strikerPivot) {
          // Sharp forward strike at u~0.18 then rebound back to rest
          if (u < 0.22) {
            t.strikerPivot.rotation.x = Math.sin((u / 0.22) * Math.PI) * 0.42;
          } else {
            const r = (u - 0.22) / 0.78;
            t.strikerPivot.rotation.x = -Math.sin(r * Math.PI) * 0.14 * (1 - r);
          }
        }
        if (t.bellPivot) {
          const bellFade = Math.max(0, 1 - u);
          t.bellPivot.rotation.x = Math.sin(u * Math.PI * 4.5) * 0.11 * bellFade;
        }
      } else {
        if (t.strikerPivot) t.strikerPivot.rotation.x = 0;
        if (t.bellPivot) t.bellPivot.rotation.x = Math.sin(this.elapsed * 1.3 + t.socketId) * 0.025;
      }

      // Bell buff ground ring indicator
      if (t.bellBuffRing) {
        t.bellBuffRing.visible = t.bellBuffTimer > 0;
        if (t.bellBuffRing.visible) {
          t.bellBuffRing.rotation.z += dt * 1.4;
        }
      }
    }
  }

  private stepSimulation(dt: number): void {
    // 1. Spawning
    if (this.waveActive) {
      this.beaconRemaining = Math.max(0, this.beaconRemaining - dt);
      this.beaconCooldown = Math.max(0, this.beaconCooldown - dt);
      this.waveElapsed += dt;
      while (this.pendingSpawns.length > 0 && this.pendingSpawns[0].spawnAt <= this.waveElapsed) {
        const next = this.pendingSpawns.shift()!;
        this.spawnEnemy(next.role, next.hpMult, next.lane);
      }
    }

    this.stepMortarShots(dt);
    // 2. Enemy movement, specials & Boss cycle
    const drummers=this.enemies.filter(e=>e.role==='war_drum');
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if(e.slowTimer<=0)e.slowPct=0;
      if (e.frostVulnTimer > 0) {
        e.frostVulnTimer = Math.max(0, e.frostVulnTimer - dt);
        if (e.frostVulnTimer === 0) e.frostVulnPct = 0;
      }
      if (e.armorBreakTimer > 0) e.armorBreakTimer = Math.max(0, e.armorBreakTimer - dt);
      if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);
      if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

      e.silenceTimer=Math.max(0,e.silenceTimer-dt);
      e.chargeTimer=Math.max(0,e.chargeTimer-dt);
      if (this.stepCampaignEnemy(e,dt)) continue;
      let speedMult = e.stunTimer > 0 ? 0 : 1 - (e.slowTimer > 0 ? e.slowPct : 0);
      const pacedByDrum=drummers.some(d=>d!==e&&d.hp>0&&d.silenceTimer<=0&&d.pos.distanceToSquared(e.pos)<13.7);
      speedMult*=Math.max(e.chargeTimer>0?1.30:1,pacedByDrum?1.22:1);
      if(e.role==='vanguard'&&e.silenceTimer<=0)speedMult*=1+Math.min(.28,e.progress*.56);

      if (e.role === 'boss') {
        speedMult *= this.updateBossPhase(e, dt);
      } else if (e.role === 'mirror_shield') {
        this.updateMirrorShieldPhase(e, dt);
      } else if (e.role === 'mist_beast') {
        speedMult *= this.updateMistBeastSprint(e, dt);
      }

      const spec = ENEMIES[e.role];
      e.moveSpeed = spec.speed * speedMult;
      const worldMove = e.moveSpeed * dt;
      const laneLen = this.world.getPathLength(e.lane);
      e.progress += worldMove / Math.max(0.01, laneLen);

      if (e.progress >= 1.0) {
        // Reached Warm Lantern Gate (Core)
        this.coreHp = Math.max(0, this.coreHp - spec.coreDamage);
        this.coreHitFlash = 1.0;
        this.audio.play('coreHit');
        this.scene.remove(e.model);
        this.enemies.splice(i, 1);
        this.hudDirty = true;

        if (this.coreHp <= 0) {
          this.screen = 'gameover';
          this.waveActive = false;
          this.audio.play('defeatGame');
          this.pushHud(true);
          return;
        }
        continue;
      }

      this.world.samplePath(e.progress, e.lane, this.tmpVec, this.tmpTan);

      // Accumulate corner turn angle for Mist-Feather Beast
      if (e.role === 'mist_beast') {
        const dot = THREE.MathUtils.clamp(
          e.prevTan.x * this.tmpTan.x + e.prevTan.z * this.tmpTan.z,
          -1,
          1
        );
        const turnDelta = Math.acos(dot);
        if (e.sprintState === 'normal' && e.turnCooldown <= 0) {
          e.accumTurnAngle = Math.max(0, e.accumTurnAngle - dt * 0.12) + turnDelta;
          if (e.accumTurnAngle >= 0.34) {
            e.sprintState = 'telegraph';
            e.sprintTimer = 0.55;
            e.accumTurnAngle = 0;
            this.audio.play('sprint');
            this.spawnPulseRing(this.tmpVec.x, this.tmpVec.y + 0.16, this.tmpVec.z, 1.5, 0x7dd3fc, 0.48, 0.72);
          }
        }
        e.prevTan.copy(this.tmpTan);
      }

      e.pos.copy(this.tmpVec);
      e.tan.copy(this.tmpTan);
      e.model.position.copy(e.pos);
      if(e.role==='glider'){
        const flap=Math.sin(this.elapsed*8.4+e.id);
        e.model.position.y+=.72+flap*.15;
        if(e.leftWing)e.leftWing.rotation.z=flap*.25;
        if(e.rightWing)e.rightWing.rotation.z=-flap*.25;
      }
      if(e.underground)e.model.position.y-=.64;
      const yaw = Math.atan2(e.tan.x, e.tan.z);
      e.model.rotation.y = yaw;

      // Walk / Gallop / Shield / Stagger animations
      e.walkPhase += dt * (spec.speed * speedMult * 3.4);
      const stride = Math.sin(e.walkPhase);

      if (e.role === 'mist_beast') {
        const gPhase = e.walkPhase * (e.sprintState === 'sprint' ? 1.45 : 1.15);
        if (e.sprintState === 'telegraph') {
          // Coiled grounded crouch before sprint burst
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = -0.45;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = -0.45;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = 0.58;
          if (e.backRightLeg) e.backRightLeg.rotation.x = 0.58;
          if (e.torso) {
            e.torso.position.y = 0.27;
            e.torso.rotation.x = 0.26;
            e.torso.scale.set(1.06, 0.92, 0.92);
          }
          if (e.headPivot) e.headPivot.rotation.x = 0.28;
          if (e.tailPivot) e.tailPivot.rotation.set(0.32, Math.sin(this.elapsed * 14 + e.id) * 0.18, 0);
        } else if (e.sprintState === 'sprint') {
          // Bounding 4-limb gallop cycle
          const fSwing = Math.sin(gPhase) * 0.92;
          const fAlt = Math.sin(gPhase + 0.42) * 0.92;
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = fSwing;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = fAlt;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = -fSwing;
          if (e.backRightLeg) e.backRightLeg.rotation.x = -fAlt;
          if (e.torso) {
            e.torso.position.y = 0.42 + Math.abs(Math.sin(gPhase)) * 0.08;
            e.torso.rotation.x = -0.14 * Math.cos(gPhase);
            e.torso.scale.set(0.96, 0.98, 1.14);
          }
          if (e.headPivot) e.headPivot.rotation.x = -0.08;
          if (e.tailPivot) e.tailPivot.rotation.set(-0.32, Math.sin(this.elapsed * 8 + e.id) * 0.16, 0);
        } else {
          // Clear 4-limb diagonal run cycle (diagonal pairs staggered cleanly)
          if (e.frontLeftLeg) e.frontLeftLeg.rotation.x = Math.sin(gPhase) * 0.72;
          if (e.backRightLeg) e.backRightLeg.rotation.x = Math.sin(gPhase + 0.35) * 0.72;
          if (e.frontRightLeg) e.frontRightLeg.rotation.x = Math.sin(gPhase + Math.PI) * 0.72;
          if (e.backLeftLeg) e.backLeftLeg.rotation.x = Math.sin(gPhase + Math.PI + 0.35) * 0.72;
          if (e.torso) {
            e.torso.position.y = 0.42 + Math.abs(Math.sin(gPhase)) * 0.05;
            e.torso.rotation.x = 0;
            e.torso.scale.set(1, 1, 1);
          }
          if (e.headPivot) e.headPivot.rotation.x = 0;
          if (e.tailPivot) e.tailPivot.rotation.set(0, Math.sin(this.elapsed * 5.0 + e.id) * 0.24, 0);
        }

        // Grounded sprint tell ring beneath paws (never hidden in low-FX)
        if (e.beastSprintRing) {
          const showTell = e.sprintState !== 'normal';
          e.beastSprintRing.visible = showTell;
          if (showTell) {
            const mat = e.beastSprintRing.material as THREE.MeshBasicMaterial;
            if (e.sprintState === 'telegraph') {
              mat.color.setHex(0x67e8f9);
              mat.opacity = 0.85;
              const s = 0.92 + Math.sin(this.elapsed * 18) * 0.14;
              e.beastSprintRing.scale.set(s, s, 1);
            } else {
              mat.color.setHex(0xbae6fd);
              mat.opacity = 0.78;
              e.beastSprintRing.scale.set(0.95, 1.38, 1);
            }
            e.beastSprintRing.rotation.z += dt * 4.5;
          }
        }
      } else if (e.role === 'scout') {
        // Tapered wrapped legs bold alternating stride + articulated arms + cape + pennant
        if (e.leftLeg) e.leftLeg.rotation.x = stride * 0.68;
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * 0.68;
        if (e.leftArm) e.leftArm.rotation.x = -stride * 0.58;
        if (e.rightArm) e.rightArm.rotation.x = stride * 0.58;
        if (e.torso) {
          e.torso.position.y = 0.48 + Math.abs(stride) * 0.055;
          e.torso.rotation.x = 0.16;
        }
        if (e.capePivot) {
          e.capePivot.rotation.x = 0.12 + Math.abs(stride) * 0.12;
        }
        if (e.pennantPivot) {
          e.pennantPivot.rotation.y = Math.sin(this.elapsed * 9.5 + e.id) * 0.28;
          e.pennantPivot.rotation.z = Math.cos(this.elapsed * 7.2 + e.id) * 0.12;
        }
      } else if (e.role === 'boss') {
        const isStaggered = e.bossPhase === 'vulnerable';
        const isTelegraph = e.bossPhase === 'telegraph';
        const isShield = e.bossPhase === 'shield';

        if (e.leftLeg) e.leftLeg.rotation.x = stride * (isStaggered ? 0.24 : 0.45) - (isStaggered ? 0.22 : 0);
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * (isStaggered ? 0.24 : 0.45) + (isStaggered ? 0.18 : 0);
        if (e.torso) {
          if (isStaggered) {
            // Clear stagger/vulnerability warning animation (knee buckle + forward droop + sway)
            e.torso.position.y = 0.58 + Math.abs(stride) * 0.02;
            e.torso.rotation.x = 0.38;
            e.torso.rotation.z = Math.sin(this.elapsed * 7.5) * 0.13;
          } else if (isTelegraph) {
            e.torso.position.y = 0.74;
            e.torso.rotation.x = -0.14;
            e.torso.rotation.z = Math.sin(this.elapsed * 16) * 0.04;
          } else {
            e.torso.position.y = 0.72 + Math.abs(stride) * 0.04;
            e.torso.rotation.x = 0;
            e.torso.rotation.z = 0;
          }
        }
        if (e.leftArm) {
          if (isStaggered) {
            e.leftArm.rotation.set(0.25, -0.58, -0.55);
          } else if (isShield) {
            e.leftArm.rotation.set(-0.25, 0.48, 0.12);
          } else if (isTelegraph) {
            e.leftArm.rotation.set(-0.18, 0.55, 0.20);
          } else {
            e.leftArm.rotation.set(-stride * 0.22, 0, 0);
          }
        }
        if (e.plumePivot) {
          if (isStaggered) {
            e.plumePivot.rotation.x = 0.38 + Math.sin(this.elapsed * 8.0) * 0.12;
            e.plumePivot.rotation.z = Math.sin(this.elapsed * 7.5) * 0.14;
          } else if (isTelegraph) {
            e.plumePivot.rotation.x = -0.22 + Math.sin(this.elapsed * 12) * 0.14;
            e.plumePivot.rotation.z = Math.cos(this.elapsed * 9) * 0.10;
          } else {
            e.plumePivot.rotation.x = Math.sin(this.elapsed * 4.2 + e.walkPhase * 0.5) * 0.14;
            e.plumePivot.rotation.z = Math.cos(this.elapsed * 3.1) * 0.08;
          }
        }
        if (e.weaponPivot) {
          if (isTelegraph) {
            e.weaponPivot.rotation.x = -0.95 + Math.sin(this.elapsed * 14) * 0.14;
            e.weaponPivot.rotation.z = 0;
          } else if (isStaggered) {
            e.weaponPivot.rotation.x = 0.72;
            e.weaponPivot.rotation.z = 0.22;
          } else if (isShield) {
            e.weaponPivot.rotation.x = -0.25;
            e.weaponPivot.rotation.z = 0;
          } else {
            e.weaponPivot.rotation.x = Math.sin(e.walkPhase) * 0.28;
            e.weaponPivot.rotation.z = 0;
          }
        }
      } else {
        if (e.leftLeg) e.leftLeg.rotation.x = stride * 0.45;
        if (e.rightLeg) e.rightLeg.rotation.x = -stride * 0.45;
        if (e.rightArm) e.rightArm.rotation.x = -stride * 0.35;
        if (e.torso) {
          e.torso.position.y = (e.role === 'swarm' ? 0.22 : 0.48) + Math.abs(stride) * 0.04;
          if (e.role === 'mirror_shield') {
            e.torso.rotation.x = e.shieldAnimAngle * 0.22;
            e.torso.rotation.y = e.shieldAnimAngle * 0.24;
          }
        }
      }

      if (e.shieldPivot) {
        const targetAngle = e.shieldState === 'open' ? 1.0 : 0.0;
        e.shieldAnimAngle += (targetAngle - e.shieldAnimAngle) * Math.min(1, dt * 10.5);
        // Dramatic swing-out and drop tell when shield opens
        e.shieldPivot.rotation.y = -e.shieldAnimAngle * 1.38;
        e.shieldPivot.rotation.z = e.shieldAnimAngle * 0.68;
        e.shieldPivot.rotation.x = e.shieldAnimAngle * 0.45;
        e.shieldPivot.position.y = e.shieldPivotBaseY - e.shieldAnimAngle * 0.16;
      }

      if (e.shieldOpenRing) {
        e.shieldOpenRing.visible = e.role === 'mirror_shield' && e.shieldState === 'open';
        if (e.shieldOpenRing.visible) {
          e.shieldOpenRing.rotation.z -= dt * 3.0;
          const pulse = 1.0 + Math.sin(this.elapsed * 10) * 0.10;
          e.shieldOpenRing.scale.setScalar(pulse);
        }
      }

      if (e.bossShieldMesh) {
        e.bossShieldMesh.rotation.y += dt * 1.9;
      }
      if (e.bossAuraMesh) {
        e.bossAuraMesh.rotation.y -= dt * 2.2;
      }

      // Armor-break ring visibility
      e.armorBreakRing.visible = e.armorBreakTimer > 0;
      if (e.armorBreakRing.visible) {
        e.armorBreakRing.rotation.z += dt * 2.2;
      }

      // HP bar color feedback
      const hpRatio = Math.max(0, e.hp / e.maxHp);
      e.hpFill.scale.x = Math.max(0.001, hpRatio);
      e.hpFill.position.x = -(1 - hpRatio) * 0.55;
      if (e.poisonTimer>0 && e.role!=='boss') {
        e.hpFillMat.color.setHex(0xa3e635);
      } else if (e.role === 'boss' && e.bossPhase === 'shield') {
        e.hpFillMat.color.setHex(0x38bdf8);
      } else if (e.role === 'boss' && e.bossPhase === 'vulnerable') {
        e.hpFillMat.color.setHex(0xfbbf24);
      } else if (e.armorBreakTimer > 0) {
        e.hpFillMat.color.setHex(0xfb923c);
      } else if (e.role === 'mirror_shield' && e.shieldState === 'open') {
        e.hpFillMat.color.setHex(0xfbbf24);
      } else if (e.role === 'mirror_shield' && e.shieldState === 'braced') {
        e.hpFillMat.color.setHex(0xe2e8f0);
      } else if (e.slowTimer > 0) {
        e.hpFillMat.color.setHex(0x67e8f9);
      } else {
        e.hpFillMat.color.setHex(0xf87171);
      }
    }

    // 3. Towers targeting, bell support & firing
    this.updateAmbientTowerIdles(dt);
    const sockets = this.stageConfig.sockets;
    for (const t of this.towers.values()) {
      if (t.chillTimer > 0) t.chillTimer = Math.max(0, t.chillTimer - dt);
      if (t.bellBuffTimer > 0) {
        t.bellBuffTimer = Math.max(0, t.bellBuffTimer - dt);
        if (t.bellBuffTimer <= 0) t.bellBuffPct = 0;
      }

      // The global beacon and local chimes use the strongest rate, never both.
      t.cooldownTimer -= dt * this.towerRateScale(t);

      const sock = sockets[t.socketId];
      const sockVisual = this.world.sockets[t.socketId];
      if (!sock || !sockVisual) continue;
      const spec = this.getTowerTier(t);

      if (t.towerId === 'arrow') {
        const target = this.findBestTarget(sock.x, sock.z, spec.range,t);
        if (target && t.turretPivot) {
          const desiredYaw = Math.atan2(target.pos.x - sock.x, target.pos.z - sock.z);
          t.aimYaw = desiredYaw;
          t.turretPivot.rotation.y = desiredYaw;
        }
        if (target && t.cooldownTimer <= 0) {
          t.cooldownTimer = spec.cooldown;
          this.fireArrow(sock, sockVisual.deckY, target, spec, t);
          if (t.evolution === 'volley') {
            const bonus = this.findTargetsInRange(sock.x, sock.z, spec.range)
              .filter(e => e !== target && !e.underground).sort((a,b) => this.compareEnemies(a,b,t.targetMode)).slice(0, 2);
            for (const foe of bonus) this.fireArrow(sock, sockVisual.deckY, foe, spec, t, true);
          }
        }
      } else if (t.towerId === 'frost') {
        if (t.cooldownTimer <= 0) {
          const targets = this.findTargetsInRange(sock.x, sock.z, spec.range);
          if (targets.length > 0) {
            t.cooldownTimer = spec.cooldown;
            this.fireFrostPulse(sock, sockVisual.rangePreviewY, targets, spec, t);
          }
        }
      } else if (t.towerId === 'thunder') {
        if (t.cooldownTimer <= 0) {
          const primary = this.findBestTarget(sock.x, sock.z, spec.range,t);
          if (primary) {
            t.cooldownTimer = spec.cooldown;
            this.fireThunderChain(sock, sockVisual.deckY, primary, spec, t);
          }
        }
      } else if (t.towerId === 'blade') {
        if (t.cooldownTimer <= 0) {
          const targets = this.findTargetsInRange(sock.x, sock.z, spec.range);
          if (targets.length > 0) {
            t.cooldownTimer = spec.cooldown;
            t.bladeSurgeTimer = 0.28;
            this.fireBladeSlash(sock, sockVisual.rangePreviewY, targets, spec, t);
          }
        }
      } else if (t.towerId === 'bell') {
        if (t.cooldownTimer <= 0) {
          const allies = this.findBuffableTowersInRange(sock.x, sock.z, spec.range);
          if (allies.length > 0 || this.waveActive) {
            t.cooldownTimer = spec.cooldown;
            t.bellSwingTimer = 1.0;
            this.fireBellChime(sock, sockVisual.rangePreviewY, allies, spec);
          }
        }
      } else if (t.cooldownTimer<=0 && this.fireCampaignTower(t,sock,sockVisual.deckY,spec)) {
        t.cooldownTimer=spec.cooldown;
      }
    }

    // 4. Arrow projectiles
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const proj = this.arrows[i];
      const target = this.enemies.find((e) => e.id === proj.targetId);
      if (target) {
        proj.lastTargetPos.copy(target.pos).add(new THREE.Vector3(0, 0.55, 0));
      }
      const delta = new THREE.Vector3().subVectors(proj.lastTargetPos, proj.pos);
      const dist = delta.length();
      const stepDist = proj.speed * dt;
      if (dist <= stepDist + 0.15) {
        if (target) {
          this.applyDamage(target, proj.damage, 'arrow', proj.armorBreak, proj.armorBreakDuration, proj.credit);
        }
        this.spawnImpactSparks(proj.lastTargetPos, 0xfcd34d, 4);
        this.scene.remove(proj.mesh);
        this.arrows.splice(i, 1);
      } else {
        delta.normalize();
        proj.pos.addScaledVector(delta, stepDist);
        proj.mesh.position.copy(proj.pos);
        proj.mesh.lookAt(proj.lastTargetPos);
      }
    }

    // 5. Wave completion check
    const waves = this.stageConfig.waves;
    if (this.waveActive && this.pendingSpawns.length === 0 && this.enemies.length === 0) {
      this.waveActive = false;
      this.beaconRemaining = 0;
      const clearedDef = this.currentWave();
      if (clearedDef.clearBonus > 0) {
        this.gold += clearedDef.clearBonus;
      }
      this.waveIndex++;
      if (this.endless && this.waveIndex > this.endlessBest) {
        this.endlessBest = this.waveIndex;
        storeEndlessBest(this.endlessBest);
      }
      this.syncFlankWarningVisual();
      this.syncActiveLanesVisual();
      if (!this.endless && this.waveIndex >= waves.length) {
        this.screen = 'victory';
        this.runStars = assessStars(this.coreHp, this.stageConfig.maxCoreHp);
        if (this.runStars > (this.stageStars[this.stageId] ?? 0)) {
          this.stageStars = { ...this.stageStars, [this.stageId]: this.runStars };
          storeStageStars(this.stageStars);
        }
        this.completedStages = {
          ...this.completedStages,
          [this.stageId]: true,
        };
        this.onVictory(this.stageId);
        this.audio.play('victory');
      } else {
        this.waveClock.prepare(INTERMISSION_SECONDS);
        this.showUpcomingApproaches();
        this.audio.play('build');
      }
      this.hudDirty = true;
      this.pushHud(true);
    }
  }

  private updateMirrorShieldPhase(e: ActiveEnemy, dt: number): void {
    e.shieldTimer -= dt;
    if (e.shieldTimer <= 0) {
      if (e.shieldState === 'braced') {
        e.shieldState = 'open';
        e.shieldTimer = 1.65;
        this.spawnPulseRing(e.pos.x, e.pos.y + 0.16, e.pos.z, 1.35, 0xfbbf24, 0.42, 0.78);
      } else {
        e.shieldState = 'braced';
        e.shieldTimer = 3.1;
      }
    }
  }

  private updateMistBeastSprint(e: ActiveEnemy, dt: number): number {
    if (e.turnCooldown > 0) {
      e.turnCooldown = Math.max(0, e.turnCooldown - dt);
    }
    if (e.sprintState === 'telegraph') {
      e.sprintTimer -= dt;
      if (e.sprintTimer <= 0) {
        e.sprintState = 'sprint';
        e.sprintTimer = 1.15;
        this.spawnImpactSparks(e.pos.clone().add(new THREE.Vector3(0, 0.35, 0)), 0xbae6fd, 6);
      }
      return 0.6;
    }
    if (e.sprintState === 'sprint') {
      e.sprintTimer -= dt;
      if (e.sprintTimer <= 0) {
        e.sprintState = 'normal';
        e.turnCooldown = 3.8;
      }
      return 1.85;
    }
    return 1.0;
  }

  private updateBossPhase(boss: ActiveEnemy, dt: number): number {
    boss.bossPhaseTimer -= dt;
    const ability=this.stageConfig.bossAbility;
    const tint=this.stageConfig.bossAccent ?? (this.stageId==='plum_pass'?0xfb7185:0x38bdf8);
    if(boss.bossPhaseTimer<=0) {
      if(boss.bossPhase==='march'){
        boss.bossPhase='telegraph';
        boss.bossPhaseTimer=ability?1.95:1.4;
        this.spawnPulseRing(boss.pos.x,boss.pos.y+.15,boss.pos.z,ability==='haste'?5.5:3.5,tint,boss.bossPhaseTimer,.84);
      }else if(boss.bossPhase==='telegraph'){
        boss.bossPhase='shield';
        boss.bossPhaseTimer=ability?2.25:2.5;
        if(boss.bossShieldMesh)boss.bossShieldMesh.visible=true;
        this.audio.play('frost');
        if(ability==='swarm'&&boss.silenceTimer<=0&&boss.bossSummons<2&&boss.progress<.84){
          boss.bossSummons++;
          for(let n=1;n<=3;n++)this.spawnEnemy('swarm',1.13,boss.lane,Math.max(0,boss.progress-n*.025));
          this.spawnPulseRing(boss.pos.x,boss.pos.y+.12,boss.pos.z,3.1,tint,.6);
        }
      }else if(boss.bossPhase==='shield'){
        const radius=ability==='haste'?6.4:5.8;
        this.spawnPulseRing(boss.pos.x,boss.pos.y+.18,boss.pos.z,radius,tint,.65);
        if((!ability||ability==='armor')&&boss.armorBreakTimer<=0){
          for(const t of this.towers.values()){
            const s=this.stageConfig.sockets[t.socketId];
            if(s&&(s.x-boss.pos.x)**2+(s.z-boss.pos.z)**2<=radius**2)t.chillTimer=ability?2.2:1.5;
          }
        }
        if(ability==='haste'&&boss.silenceTimer<=0){
          boss.chargeTimer=2.55;
          for(const e of this.findTargetsInRange(boss.pos.x,boss.pos.z,radius))if(e!==boss)e.chargeTimer=Math.max(e.chargeTimer,2.55);
        }
        boss.bossPhase='vulnerable';
        boss.bossPhaseTimer=ability?3:2.6;
        if(boss.bossShieldMesh)boss.bossShieldMesh.visible=false;
        if(boss.bossAuraMesh)boss.bossAuraMesh.visible=true;
      }else{
        boss.bossPhase='march';
        boss.bossPhaseTimer=ability?4.1:3.6;
        if(boss.bossAuraMesh)boss.bossAuraMesh.visible=false;
      }
      this.hudDirty=true;
    }
    if(boss.bossPhase==='telegraph')return .35;
    if(boss.bossPhase==='vulnerable')return ability==='haste'&&boss.chargeTimer>0?.98:.55;
    return 1;
  }

  private spawnEnemy(role: EnemyRole, hpMult: number, lane: LaneId, progress=0): void {
    const spec = ENEMIES[role];
    const scale =
      role === 'boss'
        ? this.stageId === 'plum_pass'
          ? 1.24
          : 1.38
        : role === 'mirror_shield'
          ? 1.06
          : role === 'shield'
            ? 1.05
            : role === 'mist_beast'
              ? 1.04
              : role === 'swarm'
                ? 0.78
                : 0.96;
    const modelKey: ModelKey =
      role === 'boss' && this.stageId === 'plum_pass'
        ? 'enemy_gate_warden'
        : (`enemy_${role}` as ModelKey);
    const model = (role==='boss'&&this.stageConfig.bossAbility
      ? makeCampaignBoss(this.stageConfig.bossAbility,this.stageConfig.bossAccent)
      : makeCampaignEnemy(role)) ?? instantiateModel(this.assets, modelKey, scale);
    this.world.samplePath(progress, lane, this.tmpVec, this.tmpTan);
    model.position.copy(this.tmpVec);
    this.scene.add(model);

    const hpBarGroup = new THREE.Group();
    const barY =
      role === 'boss'
        ? 3.2
        : role === 'shield' || role === 'mirror_shield'
          ? 1.98
          : role === 'mist_beast'
            ? 1.35
            : role === 'swarm'
              ? 1.05
              : 1.65;
    hpBarGroup.position.set(0, barY, 0);
    model.add(hpBarGroup);

    const barW = role === 'boss' ? 2.2 : 1.1;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(barW + 0.08, 0.16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    hpBarGroup.add(bg);

    const hpFillMat = new THREE.MeshBasicMaterial({ color: 0xf87171, side: THREE.DoubleSide });
    const hpFill = new THREE.Mesh(new THREE.PlaneGeometry(barW, 0.10), hpFillMat);
    hpFill.position.z = 0.01;
    hpBarGroup.add(hpFill);
    if (role !== 'boss' && role !== 'shield' && role !== 'mirror_shield') {
      hpBarGroup.visible = false;
    }

    const armorBreakRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.62, 16),
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    armorBreakRing.rotation.x = -Math.PI / 2;
    armorBreakRing.position.y = 0.07;
    armorBreakRing.visible = false;
    model.add(armorBreakRing);

    let shieldOpenRing: THREE.Mesh | null = null;
    if (role === 'mirror_shield') {
      shieldOpenRing = new THREE.Mesh(
        new THREE.RingGeometry(0.58, 0.78, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      shieldOpenRing.rotation.x = -Math.PI / 2;
      shieldOpenRing.position.y = 0.09;
      shieldOpenRing.visible = false;
      model.add(shieldOpenRing);
    }

    let beastSprintRing: THREE.Mesh | null = null;
    if (role === 'mist_beast') {
      beastSprintRing = new THREE.Mesh(
        new THREE.RingGeometry(0.52, 0.74, 6),
        new THREE.MeshBasicMaterial({
          color: 0x67e8f9,
          transparent: true,
          opacity: 0.82,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beastSprintRing.rotation.x = -Math.PI / 2;
      beastSprintRing.position.y = 0.08;
      beastSprintRing.visible = false;
      model.add(beastSprintRing);
    }

    let bossShieldMesh: THREE.Mesh | null = null;
    let bossAuraMesh: THREE.Mesh | null = null;
    if (role === 'boss') {
      const wardCol = this.stageConfig.bossAccent ?? (this.stageId === 'plum_pass' ? 0xfb7185 : 0x38bdf8);
      bossShieldMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.75, 1),
        new THREE.MeshBasicMaterial({
          color: wardCol,
          wireframe: true,
          transparent: true,
          opacity: 0.65,
        })
      );
      bossShieldMesh.position.y = 1.3;
      bossShieldMesh.visible = false;
      model.add(bossShieldMesh);

      bossAuraMesh = new THREE.Mesh(
        new THREE.RingGeometry(1.35, 1.75, 24),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        })
      );
      bossAuraMesh.rotation.x = -Math.PI / 2;
      bossAuraMesh.position.y = 0.12;
      bossAuraMesh.visible = false;
      model.add(bossAuraMesh);
    }

    const shieldPivot = role === 'mirror_shield' ? (model.getObjectByName('ShieldPivot') ?? null) : null;
    const maxHp = Math.round(spec.baseHp * hpMult);
    this.enemies.push({
      id: this.nextEnemyId++,
      role,
      lane,
      hp: maxHp,
      maxHp,
      progress,
      pos: this.tmpVec.clone(),
      tan: this.tmpTan.clone(),
      prevTan: this.tmpTan.clone(),
      accumTurnAngle: 0,
      model,
      torso: model.getObjectByName('Torso') ?? null,
      leftLeg: model.getObjectByName('LeftLeg') ?? null,
      rightLeg: model.getObjectByName('RightLeg') ?? null,
      leftArm: model.getObjectByName('LeftArm') ?? null,
      rightArm: model.getObjectByName('RightArm') ?? null,
      capePivot: role === 'scout' ? (model.getObjectByName('CapePivot') ?? null) : null,
      pennantPivot: role === 'scout' ? (model.getObjectByName('PennantPivot') ?? null) : null,
      hpBarGroup,
      hpFill,
      hpFillMat,
      armorBreakRing,
      slowTimer: 0,
      slowPct: 0,
      frostVulnTimer: 0,
      frostVulnPct: 0,
      armorBreakTimer: 0,
      armorBreakPct: 0,
      stunTimer: 0,
      hitFlashTimer: 0,
      shieldPivot,
      shieldPivotBaseY: shieldPivot ? shieldPivot.position.y : 0.34,
      shieldOpenRing,
      shieldState: 'braced',
      shieldTimer: 2.6 + Math.random() * 0.6,
      shieldAnimAngle: 0,
      headPivot: model.getObjectByName('HeadPivot') ?? null,
      tailPivot: role === 'mist_beast' ? (model.getObjectByName('TailPivot') ?? null) : null,
      frontLeftLeg: role === 'mist_beast' ? (model.getObjectByName('FrontLeftLeg') ?? null) : null,
      frontRightLeg: role === 'mist_beast' ? (model.getObjectByName('FrontRightLeg') ?? null) : null,
      backLeftLeg: role === 'mist_beast' ? (model.getObjectByName('BackLeftLeg') ?? null) : null,
      backRightLeg: role === 'mist_beast' ? (model.getObjectByName('BackRightLeg') ?? null) : null,
      beastSprintRing,
      sprintState: 'normal',
      sprintTimer: 0,
      turnCooldown: 0.4,
      plumePivot: role === 'boss' ? (model.getObjectByName('PlumePivot') ?? null) : null,
      weaponPivot: role === 'boss' ? (model.getObjectByName('WeaponPivot') ?? null) : null,
      bossPhase: 'march',
      bossPhaseTimer: 3.5,
      moveSpeed: spec.speed,
      bossShieldMesh,
      bossAuraMesh,
      walkPhase: Math.random() * 6,
      specialAge:0,specialPulse:1.7,underground:false,silenceTimer:0,
      poisonTimer:0,poisonTick:.5,poisonDps:0,chargeTimer:0,bossSummons:0,
      leftWing:model.getObjectByName('LeftWing') ?? null,
      rightWing:model.getObjectByName('RightWing') ?? null,
    });
    this.hudDirty = true;
  }

  private stepCampaignEnemy(e:ActiveEnemy,dt:number):boolean {
    e.specialAge+=dt;
    if(e.poisonTimer>0){
      e.poisonTimer-=dt;
      e.poisonTick-=dt;
      if(e.poisonTick<=0){
        e.poisonTick+=.5;
        this.applyDamage(e,e.poisonDps*.5,'venom',0,0,e.poisonCredit);
        if(e.hp<=0)return true;
      }
      if(e.poisonTimer<=0){e.poisonDps=0;e.poisonTick=.5;e.poisonCredit=undefined;}
    }
    e.specialPulse-=dt;
    if(e.role==='burrower'){
      const previous=e.underground;
      e.underground=e.silenceTimer<=0&&e.specialAge%3.15>=1.94&&e.progress<.95;
      if(e.underground!==previous)this.spawnPulseRing(e.pos.x,e.pos.y+.07,e.pos.z,.82,0xb99cdd,.33,.51);
    }
    if(e.role==='medic'&&e.specialPulse<=0&&e.silenceTimer<=0){
      e.specialPulse=2.6;
      const allies=this.findTargetsInRange(e.pos.x,e.pos.z,3.25)
        .filter(a=>a!==e&&a.role!=='boss'&&a.hp<a.maxHp)
        .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp).slice(0,3);
      for(const ally of allies){
        const healing=(ally.poisonTimer>0?.3:1)*Math.min(31,ally.maxHp*.22);
        ally.hp=Math.min(ally.maxHp,ally.hp+healing);
        if(!this.lowFx)this.spawnLightningArc(e.pos.clone().add(new THREE.Vector3(0,1,0)),ally.pos.clone().add(new THREE.Vector3(0,.7,0)),0x9cf3a9);
      }
      if(allies.length)this.spawnPulseRing(e.pos.x,e.pos.y+.08,e.pos.z,3.25,0x9cf3a9,.48,.56);
    }
    if(e.role==='war_drum'&&e.specialPulse<=0&&e.silenceTimer<=0){
      e.specialPulse=1.8;
      this.spawnPulseRing(e.pos.x,e.pos.y+.08,e.pos.z,3.7,0xff925a,.48,.62);
    }
    return false;
  }

  private removeMortar(s:MortarShot){
    this.scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();
  }

  private stepMortarShots(dt:number){
    for(let i=this.mortarShots.length-1;i>=0;i--){
      const s=this.mortarShots[i];
      s.age+=dt;
      const t=Math.min(1,s.age/s.flight);
      s.mesh.position.lerpVectors(s.origin,s.destination,t);
      s.mesh.position.y+=Math.sin(Math.PI*t)*2.3;
      if(t<1)continue;
      const target=s.destination;
      this.spawnPulseRing(target.x,target.y+.07,target.z,s.radius,0xffa15c,.41);
      this.spawnImpactSparks(target,0xffa15c,this.lowFx?2:8);
      for(const e of this.findTargetsInRange(target.x,target.z,s.radius)){
        const d=Math.hypot(e.pos.x-target.x,e.pos.z-target.z);
        this.applyDamage(e,s.damage*(1-.25*d/s.radius),'mortar',0,0,s.credit);
      }
      this.removeMortar(s);this.mortarShots.splice(i,1);
    }
  }

  private fireCampaignTower(t:BuiltTower,sock:{x:number;z:number},baseY:number,spec:TowerTierSpec):boolean {
    const id=t.towerId;
    const tone=new THREE.Color(TOWERS[id].accentColor).getHex();
    const origin=new THREE.Vector3(sock.x,baseY+1.42,sock.z);
    if(id==='wind'){
      const crowd=this.findTargetsInRange(sock.x,sock.z,spec.range).filter(e=>!e.underground)
        .sort((a,b)=>this.compareEnemies(a,b,t.targetMode)).slice(0,spec.targetLimit??4);
      if(!crowd.length)return false;
      this.spawnPulseRing(sock.x,baseY+.14,sock.z,spec.range,tone,.46);
      for(const enemy of crowd){
        if(enemy.role!=='boss')enemy.progress=Math.max(0,enemy.progress-(spec.knockback??1)/this.world.getPathLength(enemy.lane));
        if(enemy.role==='boss'&&this.stageConfig.bossAbility==='haste'){
          enemy.silenceTimer=Math.max(enemy.silenceTimer,1.90);
          enemy.chargeTimer=0;
        }
        enemy.slowTimer=Math.max(enemy.slowTimer,spec.slowDuration??.8);
        enemy.slowPct=Math.max(enemy.slowPct,spec.slowPct??.17);
        this.applyDamage(enemy,spec.damage,'wind',0,0,t.damageDone);
      }
      this.audio.play('frost');
      return true;
    }
    const target=this.findBestTarget(sock.x,sock.z,spec.range,t);
    if(!target)return false;
    if(t.campaignRotor && (id==='mortar'||id==='solar'))t.campaignRotor.rotation.y=Math.atan2(target.pos.x-sock.x,target.pos.z-sock.z);
    if(id==='mortar'){
      const flight=.40+Math.min(.25,origin.distanceTo(target.pos)*.027);
      const predicted=new THREE.Vector3(),tangent=new THREE.Vector3();
      const ahead=Math.min(.995,target.progress+ENEMIES[target.role].speed*(target.slowTimer>0?1-target.slowPct:1)*flight*.85/this.world.getPathLength(target.lane));
      this.world.samplePath(ahead,target.lane,predicted,tangent);
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(.11,8,6),new THREE.MeshBasicMaterial({color:tone}));
      mesh.position.copy(origin);this.scene.add(mesh);
      this.mortarShots.push({mesh,origin,destination:predicted,credit:t.damageDone,damage:spec.damage,radius:spec.splashRadius??1.8,age:0,flight});
      this.audio.play('blade');return true;
    }
    if(id==='venom'){
      this.spawnPulseRing(target.pos.x,target.pos.y+.12,target.pos.z,spec.splashRadius??1.3,tone,.52,.68);
      if(!this.lowFx){
        this.spawnPulseRing(target.pos.x,target.pos.y+.38,target.pos.z,(spec.splashRadius??1.3)*.82,tone,.84,.33);
        this.spawnImpactSparks(target.pos.clone().add(new THREE.Vector3(0,.45,0)),tone,3);
      }
      for(const enemy of this.findTargetsInRange(target.pos.x,target.pos.z,spec.splashRadius??1.3)){
        const dps = spec.poisonDps ?? 15;
        if (enemy.poisonTimer <= 0 || dps >= enemy.poisonDps) {
          enemy.poisonCredit = t.damageDone;
          enemy.poisonDps = dps;
          enemy.poisonTimer = Math.max(enemy.poisonTimer, spec.poisonSeconds ?? 3);
        }
        this.applyDamage(enemy,spec.damage,id,0,0,t.damageDone);
      }
      this.audio.play('frost');return true;
    }
    if(id==='arcane'){
      target.silenceTimer=Math.max(target.silenceTimer,spec.silenceSeconds??2.4);
      target.underground=false;
      target.chargeTimer=0;
      this.spawnLightningArc(origin,target.pos.clone().add(new THREE.Vector3(0,.75,0)),tone);
      this.spawnPulseRing(target.pos.x,target.pos.y+.1,target.pos.z,1.14,tone,.4,.78);
      this.applyDamage(target,spec.damage*(target.role==='burrower'?1.26:1),id,0,0,t.damageDone);
      this.audio.play('thunder');return true;
    }
    if(id==='solar'){
      const aim=target.pos.clone().add(new THREE.Vector3(0,target.role==='glider'?1.6:target.role==='boss'?1.5:.81,0));
      this.spawnSolarBeam(origin,aim,tone);
      if(!this.lowFx)this.spawnImpactSparks(aim,tone,4);
      this.applyDamage(target,spec.damage*(this.targetScore(target,id)>1.49?(spec.eliteMult??1.30):1),id,0,0,t.damageDone);
      this.audio.play('arrow');return true;
    }
    return false;
  }

  private compareEnemies(a: ActiveEnemy, b: ActiveEnemy, mode: TargetMode): number {
    const profile = (e: ActiveEnemy) => ({
      id: e.id, lane: e.lane, progress: e.progress, hp: e.hp, routeLength: this.world.getPathLength(e.lane),
      speed: e.stunTimer > 0 ? 0 : e.moveSpeed,
      shield: e.armorBreakTimer <= 0 && (e.role === 'shield' || e.role === 'vanguard' ||
        (e.role === 'mirror_shield' && e.shieldState === 'braced') || (e.role === 'boss' && e.bossPhase === 'shield')),
    });
    return compareTargets(profile(a), profile(b), mode);
  }

  private findBestTarget(tx: number, tz: number, range: number, t: BuiltTower): ActiveEnemy | null {
    const r2 = range * range;
    let best: ActiveEnemy | null = null;
    for (const e of this.enemies) {
      const dx = e.pos.x - tx;
      const dz = e.pos.z - tz;
      if (e.hp > 0 && dx * dx + dz * dz <= r2 && (!e.underground || t.towerId === 'arcane')) {
        if (!best || (t.targetMode === 'auto'
          ? this.targetScore(e, t.towerId) > this.targetScore(best, t.towerId)
          : this.compareEnemies(e, best, t.targetMode) < 0)) best = e;
      }
    }
    return best;
  }

  private targetScore(e:ActiveEnemy,source?:TowerId):number {
    if(source==='solar'&&['boss','vanguard','glider','mirror_shield'].includes(e.role))return e.progress+1.5;
    if(source==='arcane'&&['burrower','war_drum','medic','boss'].includes(e.role))return e.progress+(e.silenceTimer<.35?1.6:.70);
    return e.progress;
  }

  private findTargetsInRange(tx: number, tz: number, range: number): ActiveEnemy[] {
    const r2 = range * range;
    const list: ActiveEnemy[] = [];
    for (const e of this.enemies) {
      const dx = e.pos.x - tx;
      const dz = e.pos.z - tz;
      if (dx * dx + dz * dz <= r2) list.push(e);
    }
    return list;
  }

  private findBuffableTowersInRange(tx: number, tz: number, range: number): BuiltTower[] {
    const r2 = range * range;
    const sockets = this.stageConfig.sockets;
    const list: BuiltTower[] = [];
    for (const other of this.towers.values()) {
      // Never affects other Chime Gantry (bell) towers
      if (other.towerId === 'bell') continue;
      const os = sockets[other.socketId];
      if (!os) continue;
      const dx = os.x - tx;
      const dz = os.z - tz;
      if (dx * dx + dz * dz <= r2) {
        list.push(other);
      }
    }
    return list;
  }

  private fireArrow(
    sock: { x: number; z: number },
    baseY: number,
    target: ActiveEnemy,
    spec: TowerTierSpec,
    t: BuiltTower,
    silent = false
  ): void {
    if (!silent) this.audio.play('arrow');
    const boltGroup = new THREE.Group();
    const evolution = t.evolution;
    const color = evolution ? EVOLUTIONS[evolution].color : spec.level === 3 ? 0x67e8f9 : 0xfde68a;
    let boltMaterial = this.boltMaterials.get(color);
    if (!boltMaterial) {
      boltMaterial = new THREE.MeshBasicMaterial({ color });
      this.boltMaterials.set(color, boltMaterial);
    }
    const shaft = new THREE.Mesh(this.boltGeometry, boltMaterial);
    shaft.rotation.x = Math.PI / 2;
    boltGroup.add(shaft);

    const startY = baseY + 1.65 + (spec.level - 1) * 0.25;
    const pos = new THREE.Vector3(sock.x, startY, sock.z);
    boltGroup.position.copy(pos);
    this.scene.add(boltGroup);

    this.arrows.push({
      mesh: boltGroup,
      pos,
      targetId: target.id,
      lastTargetPos: target.pos.clone().add(new THREE.Vector3(0, 0.55, 0)),
      damage: spec.damage,
      armorBreak: spec.armorBreak ?? 0,
      armorBreakDuration: spec.armorBreakDuration ?? 2.2,
      speed: 24,
      fromArrow: true,
      credit: t.damageDone,
    });
  }

  private fireFrostPulse(
    sock: { x: number; z: number },
    pulseY: number,
    targets: ActiveEnemy[],
    spec: TowerTierSpec,
    t: BuiltTower
  ): void {
    const evolution = t.evolution;
    this.audio.play('frost');
    this.spawnPulseRing(sock.x, pulseY, sock.z, spec.range, evolution ? EVOLUTIONS[evolution].color : 0x67e8f9, 0.42);
    const freeze = new Set(evolution === 'icebind'
      ? targets.filter(e => e.role !== 'boss' && !e.underground).sort((a,b) => this.compareEnemies(a,b,t.targetMode)).slice(0,4)
      : []);
    for (const e of targets) {
      if (evolution && e.underground) continue;
      if (freeze.has(e)) {
        e.stunTimer = Math.max(.85, e.stunTimer);
        if (!this.lowFx) this.spawnPulseRing(e.pos.x, e.pos.y + .13, e.pos.z, .73, 0xcff6ff, .34, .68);
      }
      if (spec.slowPct && spec.slowDuration) {
        if (e.slowTimer <= 0 || spec.slowPct >= e.slowPct) {
          e.slowPct = spec.slowPct;
        }
        e.slowTimer = Math.max(e.slowTimer, spec.slowDuration);
      }
      if (spec.frostVuln) {
        // A weaker Frost pulse cannot accidentally extend a stronger Brittle mark.
        if (e.frostVulnTimer <= 0 || spec.frostVuln >= e.frostVulnPct) {
          const duration = spec.slowDuration ?? 3.0;
          e.frostVulnTimer = spec.frostVuln === e.frostVulnPct ? Math.max(e.frostVulnTimer, duration) : duration;
          e.frostVulnPct = spec.frostVuln;
        }
      }
      this.applyDamage(e, spec.damage, 'frost', 0, 0, t.damageDone);
    }
  }

  private fireThunderChain(
    sock: { x: number; z: number },
    baseY: number,
    primary: ActiveEnemy,
    spec: TowerTierSpec,
    t: BuiltTower
  ): void {
    this.audio.play('thunder');
    const maxHops = spec.chainCount ?? 3;
    const falloff = spec.chainFalloff ?? 0.8;
    const jumpR2 = (spec.chainRadius ?? 3.5) ** 2;

    const hitIds = new Set<number>();
    const chain: ActiveEnemy[] = [primary];
    hitIds.add(primary.id);

    let curr = primary;
    for (let h = 1; h < maxHops; h++) {
      let next: ActiveEnemy | null = null;
      let bestD2 = jumpR2;
      for (const e of this.enemies) {
        if (hitIds.has(e.id) || e.underground) continue;
        const dx = e.pos.x - curr.pos.x;
        const dz = e.pos.z - curr.pos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 <= bestD2) {
          bestD2 = d2;
          next = e;
        }
      }
      if (!next) break;
      chain.push(next);
      hitIds.add(next.id);
      curr = next;
    }

    let prevPt = new THREE.Vector3(sock.x, baseY + 1.9, sock.z);
    let dmg = spec.damage;
    for (const e of chain) {
      const targetPt = new THREE.Vector3(e.pos.x, e.pos.y + 0.65, e.pos.z);
      this.spawnLightningArc(prevPt, targetPt, spec.level === 3 ? 0xe0e7ff : 0xc4b5fd);
      this.spawnImpactSparks(targetPt, 0xc4b5fd, 5);
      if (spec.stunDuration && e.role !== 'boss') {
        e.stunTimer = Math.max(e.stunTimer, spec.stunDuration);
      }
      this.applyDamage(e, dmg, 'thunder', 0, 0, t.damageDone);
      prevPt = targetPt;
      dmg *= falloff;
    }
  }

  private fireBladeSlash(
    sock: { x: number; z: number },
    pulseY: number,
    targets: ActiveEnemy[],
    spec: TowerTierSpec,
    t: BuiltTower
  ): void {
    this.audio.play('blade');
    this.spawnPulseRing(sock.x, pulseY + 0.35, sock.z, spec.range, 0xfb923c, 0.28, 0.72);
    const breakPct = spec.armorBreak ?? 0.25;
    const breakDur = spec.armorBreakDuration ?? 3.4;
    for (const e of targets) {
      this.spawnImpactSparks(e.pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xfb923c, 3);
      this.applyDamage(e, spec.damage, 'blade', breakPct, breakDur, t.damageDone);
    }
  }

  private fireBellChime(
    sock: { x: number; z: number },
    pulseY: number,
    allies: BuiltTower[],
    spec: TowerTierSpec
  ): void {
    this.audio.play('bell');
    // Subtle opaque/readable expanding golden-bronze bell ring pulse
    this.spawnPulseRing(sock.x, pulseY + 0.08, sock.z, spec.range, 0xfbbf24, 0.72, 0.54);
    const buffPct = spec.buffRatePct ?? 0.15;
    const buffDur = spec.buffDuration ?? 3.2;
    for (const other of allies) {
      if (other.towerId === 'bell') continue;
      // A weaker chime cannot turn a stronger boost into a permanent upgrade.
      if (other.bellBuffTimer > 0 && buffPct < other.bellBuffPct) continue;
      other.bellBuffTimer = other.bellBuffPct === buffPct ? Math.max(other.bellBuffTimer, buffDur) : buffDur;
      other.bellBuffPct = buffPct;
    }
  }

  private applyDamage(
    enemy: ActiveEnemy,
    rawDmg: number,
    source: TowerId,
    armorBreak: number,
    armorBreakDuration: number,
    credit?: BuiltTower['damageDone']
  ): void {
    if (enemy.hp <= 0 || (enemy.underground && !['arcane','mortar','venom'].includes(source))) return;

    // Non-stacking exposed-armor mark: refresh duration and take max percentage
    if (armorBreak > 0) {
      enemy.armorBreakPct = Math.max(enemy.armorBreakPct, armorBreak);
      enemy.armorBreakTimer = Math.max(enemy.armorBreakTimer, armorBreakDuration > 0 ? armorBreakDuration : 3.2);
    }

    const spec = ENEMIES[enemy.role];
    let mult = 1.0;

    if (enemy.role === 'mirror_shield') {
      const shieldBlocking = enemy.shieldState === 'braced' && enemy.armorBreakTimer <= 0;
      if (shieldBlocking) {
        if (source === 'arrow') mult *= spec.arrowMult;
        else if (source === 'thunder') mult *= spec.thunderMult;
        else if (source === 'frost') mult *= 0.85;
        else if (source === 'blade') mult *= spec.bladeMult;
      } else {
        // Shield lowered or armor exposed by Whirling Blade Mechanism
        if (source === 'arrow') mult *= 1.15;
        else if (source === 'thunder') mult *= 1.2;
        else if (source === 'blade') mult *= 1.25;
      }
    } else {
      if (source === 'arrow') mult *= spec.arrowMult;
      if (source === 'thunder') mult *= spec.thunderMult;
      if (source === 'blade') mult *= spec.bladeMult;
    }

    if (enemy.frostVulnTimer > 0) mult *= 1 + enemy.frostVulnPct;
    if (enemy.armorBreakTimer > 0) mult *= 1 + enemy.armorBreakPct;

    if(enemy.role==='glider'){
      if(source==='mortar')mult*=.33;
      if(source==='wind')mult*=1.65;
    }
    if(enemy.role==='vanguard'&&source==='solar')mult*=1.22;
    if (enemy.role === 'boss') {
      const bossAbility=this.stageConfig.bossAbility;
      if(enemy.bossPhase==='shield'){
        const counter=(bossAbility==='armor'&&(source==='solar'||enemy.armorBreakTimer>0))||
          (bossAbility==='swarm'&&(source==='arcane'||enemy.silenceTimer>0))||
          (bossAbility==='haste'&&(source==='wind'||enemy.silenceTimer>0));
        mult*=counter ? .83 : bossAbility ? .55 : .35;
      }else if (enemy.bossPhase === 'vulnerable') mult *= bossAbility?1.68:1.5;
    }

    const damage = rawDmg * mult;
    if (credit) credit.value += Math.max(0, Math.min(enemy.hp, damage));
    enemy.hp -= damage;
    enemy.hpBarGroup.visible = true;
    enemy.hitFlashTimer = 0.12;

    if (enemy.hp <= 0) {
      this.gold += spec.gold;
      this.kills += 1;
      this.audio.play('defeat');
      this.spawnImpactSparks(enemy.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x67e8f9, 8);
      this.scene.remove(enemy.model);
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) this.enemies.splice(idx, 1);
      if(enemy.role==='splitter'&&enemy.silenceTimer<=0){
        this.spawnEnemy('swarm',.84,enemy.lane,Math.max(0,enemy.progress-.018));
        this.spawnEnemy('swarm',.84,enemy.lane,Math.max(0,enemy.progress-.043));
      }
      this.hudDirty = true;
    } else if (source === 'arrow') {
      this.audio.play('hit');
    }
  }

  private spawnBuildBurst(origin: THREE.Vector3, colorHex: string): void {
    const col = new THREE.Color(colorHex).getHex();
    this.spawnPulseRing(origin.x, origin.y + 0.35, origin.z, 1.85, col, 0.38);
    if (!this.lowFx) {
      this.spawnImpactSparks(new THREE.Vector3(origin.x, origin.y + 0.7, origin.z), col, 10);
    }
  }

  private spawnPulseRing(
    x: number,
    y: number,
    z: number,
    maxRadius: number,
    colorHex: number,
    duration: number,
    peakOpacity = 0.85
  ): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: peakOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.0, 40), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.25);
    this.scene.add(mesh);
    this.pulseVfx.push({
      mesh,
      mat,
      age: 0,
      maxAge: duration,
      startScale: 0.25,
      endScale: maxRadius,
      peakOpacity,
    });
  }

  private spawnLightningArc(a: THREE.Vector3, b: THREE.Vector3, colorHex: number): void {
    const pts: THREE.Vector3[] = [];
    const segs = this.lowFx ? 3 : 6;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      if (i > 0 && i < segs) {
        p.x += (Math.random() - 0.5) * 0.45;
        p.y += (Math.random() - 0.5) * 0.35 + 0.15;
        p.z += (Math.random() - 0.5) * 0.45;
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 1.0 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.lightningVfx.push({ line, mat, age: 0, maxAge: 0.18 });
  }

  private spawnSolarBeam(start:THREE.Vector3,end:THREE.Vector3,color:number):void{
    const ray=end.clone().sub(start),len=ray.length();
    if(len<.1)return;
    const geo=new THREE.CylinderGeometry(.034,.045,len,6,1,true);
    const outer=new THREE.CylinderGeometry(.095,.11,len,6,1,true);
    const core=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffefd3,transparent:true,opacity:.94,depthWrite:false}));
    const halo=new THREE.Mesh(outer,new THREE.MeshBasicMaterial({color,transparent:true,opacity:.64,blending:THREE.AdditiveBlending,depthWrite:false}));
    for(const mesh of [core,halo]){
      mesh.position.copy(start).addScaledVector(ray,.50);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),ray.clone().normalize());
      this.scene.add(mesh);
    }
    this.campaignBeams.push({core,halo,age:0});
  }

  private removeBeam(v:BeamVfx):void{
    for(const mesh of [v.core,v.halo]){this.scene.remove(mesh);mesh.material.dispose();mesh.geometry.dispose();}
  }

  private spawnImpactSparks(origin: THREE.Vector3, colorHex: number, count: number): void {
    if (this.lowFx) return;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);
      this.sparks.push({
        mesh,
        mat,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.6 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.5
        ),
        age: 0,
        maxAge: 0.32 + Math.random() * 0.14,
      });
    }
  }

  private updateVfx(dt: number): void {
    for(let i=this.campaignBeams.length-1;i>=0;i--){
      const beam=this.campaignBeams[i];
      beam.age+=dt;
      const rest=Math.max(0,1-beam.age/.22);
      beam.core.material.opacity=.95*rest;
      beam.halo.material.opacity=.64*rest;
      if(!rest){this.removeBeam(beam);this.campaignBeams.splice(i,1);}
    }

    for (let i = this.pulseVfx.length - 1; i >= 0; i--) {
      const v = this.pulseVfx[i];
      v.age += dt;
      const u = Math.min(1, v.age / v.maxAge);
      v.mesh.scale.setScalar(v.startScale + (v.endScale - v.startScale) * u);
      v.mat.opacity = v.peakOpacity * (1 - u);
      if (v.age >= v.maxAge) {
        this.scene.remove(v.mesh);
        v.mesh.geometry.dispose();
        v.mat.dispose();
        this.pulseVfx.splice(i, 1);
      }
    }

    for (let i = this.lightningVfx.length - 1; i >= 0; i--) {
      const l = this.lightningVfx[i];
      l.age += dt;
      l.mat.opacity = 1 - Math.min(1, l.age / l.maxAge);
      if (l.age >= l.maxAge) {
        this.scene.remove(l.line);
        l.line.geometry.dispose();
        l.mat.dispose();
        this.lightningVfx.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.age += dt;
      s.vel.y -= 9.5 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mat.opacity = 1 - Math.min(1, s.age / s.maxAge);
      if (s.age >= s.maxAge) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mat.dispose();
        this.sparks.splice(i, 1);
      }
    }
  }

  public getHudSnapshot(): HudSnapshot {
    const waves = this.stageConfig.waves;
    const waveDef = this.currentWave();
    const bossEnemy = this.enemies.find((e) => e.role === 'boss') ?? null;

    return {
      stageId: this.stageId,
      stageTitle: this.stageConfig.title,
      endless: this.endless,
      endlessBest: this.endlessBest,
      wavesDefended: this.waveIndex,
      completedStages: { ...this.completedStages },
      stageStars: this.stageStars,
      runStars: this.runStars,
      beaconCooldown: this.beaconCooldown,
      beaconRemaining: this.beaconRemaining,
      callBonus: earlyWaveGold(this.waveClock.remaining),
      screen: this.screen,
      gold: this.gold,
      coreHp: this.coreHp,
      maxCoreHp: this.stageConfig.maxCoreHp,
      wave: (this.endless || this.waveActive) ? this.waveIndex + 1 : this.screen === 'gameover' ? this.waveIndex + 1 : Math.min(this.waveIndex + 1, waves.length),
      totalWaves: waves.length,
      waveActive: this.waveActive,
      prepRemaining: this.waveClock.remaining,
      prepDuration: this.waveClock.duration,
      wavePreview: waveDef.previewText,
      wavePreviewEn: waveDef.previewEn,
      waveLaneBadges: waveDef.laneBadges ?? [],
      waveCounterTower: waveDef.counterTower,
      waveCounterLabel: waveDef.counterLabel,
      paused: this.paused,
      speed: this.speed,
      lowFx: this.lowFx,
      kills: this.kills,
      selectedSocketId: this.selectedSocketId,
      boss: bossEnemy
        ? {
            active: true,
            name: this.stageConfig.bossName ?? ENEMIES.boss.name,
            hp: Math.max(0, Math.ceil(bossEnemy.hp)),
            maxHp: bossEnemy.maxHp,
            phase: bossEnemy.bossPhase,
            ability: this.stageConfig.bossAbility,
          }
        : null,
    };
  }

  public getEnemyCount(): number {
    return this.enemies.length;
  }

  public getTowerCount(): number {
    return this.towers.size;
  }

  public getTowersInfo(): DebugTowerInfo[] {
    return Array.from(this.towers.values()).map((t) => ({
      socketId: t.socketId,
      evolution: t.evolution,
      towerId: t.towerId,
      level: t.level,
      bellBuffTimer: Number(t.bellBuffTimer.toFixed(3)),
      bellBuffPct: t.bellBuffPct,
      targetMode: t.targetMode,
      damageDone: t.damageDone.value,
    }));
  }

  public getEnemiesInfo(): DebugEnemyInfo[] {
    return this.enemies.map((e) => ({
      id: e.id,
      role: e.role,
      lane: e.lane,
      hp: Math.round(e.hp * 10) / 10,
      maxHp: e.maxHp,
      armorBreakTimer: Number(e.armorBreakTimer.toFixed(3)),
      armorBreakPct: e.armorBreakPct,
      slowTimer: Number(e.slowTimer.toFixed(3)),
      stunTimer: Number(e.stunTimer.toFixed(3)),
      frostMarkPct: e.frostVulnTimer > 0 ? e.frostVulnPct : 0,
      shieldState: e.role === 'mirror_shield' ? e.shieldState : 'none',
      sprintState: e.role === 'mist_beast' ? e.sprintState : 'none',
      silenced:e.silenceTimer>0,underground:e.underground,poisoned:e.poisonTimer>0,
      bossPhase:e.role==='boss'?e.bossPhase:undefined,
    }));
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && !this.hudDirty && now - this.lastHudPush < 120) return;
    this.hudDirty = false;
    this.lastHudPush = now;
    this.onHudChange(this.getHudSnapshot());
  }
}
