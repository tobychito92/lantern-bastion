import * as THREE from 'three';

import { loadAllAssets } from './assets';
import { AudioSystem } from './audio';
import { GameController } from './game';
import { HudController } from './hud';
import {
  DEFAULT_COMPLETED_STAGES,
  loadCompletedStages,
  loadLowFxPreference,
  loadRecord,
  markStageCompleted,
  saveLowFxPreference,
  saveRecord,
} from './platform';
import { STAGES } from './config';
import { StageConfig, StageId, TowerId } from './types';

async function bootstrap(): Promise<void> {
  const rootEl = document.getElementById('game-root')!;
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const initialLowFx = loadLowFxPreference();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.shadowMap.enabled = !initialLowFx;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f1a2e);

  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.5, 180);
  const initialStage: StageId = 'snow_bastion';
  let activeStageConfig: StageConfig = STAGES[initialStage];

  const lookTarget = new THREE.Vector3(
    activeStageConfig.cameraTarget.x,
    activeStageConfig.cameraTarget.y,
    activeStageConfig.cameraTarget.z
  );
  const baseCamOffset = new THREE.Vector3(
    activeStageConfig.cameraOffset.x,
    activeStageConfig.cameraOffset.y,
    activeStageConfig.cameraOffset.z
  );

  let hud: HudController | null = null;

  const applyLayout = (): void => {
    const w = Math.max(1, rootEl.clientWidth || window.innerWidth);
    const h = Math.max(1, rootEl.clientHeight || window.innerHeight);
    const aspect = w / h;

    camera.aspect = aspect;
    // Pull back gracefully on narrow / portrait screens so all sockets, spawns, and core gate stay in view
    const zoomFactor = aspect < 1.28 ? Math.min(2.55, 1.28 / Math.max(0.45, aspect)) : 1.0;
    camera.position.copy(lookTarget).addScaledVector(baseCamOffset, zoomFactor);
    camera.lookAt(lookTarget);
    camera.updateProjectionMatrix();

    renderer.setSize(w, h, false);
    hud?.updateAnchoredMenuPosition();
  };

  applyLayout();
  window.addEventListener('resize', applyLayout);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    applyLayout();
  });

  // Load local GLBs, textures, fonts, and persistent completion badges without blocking boot
  const [assets, completedStages] = await Promise.all([
    loadAllAssets(),
    loadCompletedStages().catch(() => ({ ...DEFAULT_COMPLETED_STAGES })),
    document.fonts.ready.catch(() => undefined),
    loadRecord('best_wave', 0),
  ]);

  const audio = new AudioSystem();

  let lastSavedWave = 0;
  const game = new GameController(
    scene,
    camera,
    assets,
    audio,
    initialStage,
    completedStages,
    initialLowFx,
    (snap) => {
      hud?.render(snap);
      if (snap.wave > lastSavedWave) {
        lastSavedWave = snap.wave;
        void saveRecord('best_wave', lastSavedWave);
      }
    },
    (clearedStageId) => {
      void markStageCompleted(clearedStageId).then((updated) => {
        game.setCompletedStages(updated);
      });
    },
    (nextConfig) => {
      activeStageConfig = nextConfig;
      lookTarget.set(nextConfig.cameraTarget.x, nextConfig.cameraTarget.y, nextConfig.cameraTarget.z);
      baseCamOffset.set(nextConfig.cameraOffset.x, nextConfig.cameraOffset.y, nextConfig.cameraOffset.z);
      applyLayout();
    },
    (lowFxEnabled) => {
      renderer.shadowMap.enabled = !lowFxEnabled;
      renderer.shadowMap.needsUpdate = true;
      saveLowFxPreference(lowFxEnabled);
    }
  );

  hud = new HudController(game, audio, camera);
  hud.render(game.getHudSnapshot());

  // Raycast interaction strictly on canvas (never through UI overlays)
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const pickSocketId = (clientX: number, clientY: number): number | null => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(game.world.socketHitMeshes, false);
    if (hits.length > 0) {
      const sid = hits[0].object.userData.socketId;
      return typeof sid === 'number' ? sid : null;
    }
    return null;
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas) return;
    if (game.screen !== 'playing') return;
    audio.unlock();
    const sid = pickSocketId(e.clientX, e.clientY);
    if (sid !== null) {
      audio.play('ui');
      game.selectSocket(sid);
    } else if (game.selectedSocketId !== null) {
      game.selectSocket(null);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.target !== canvas || game.screen !== 'playing') return;
    if (game.selectedSocketId !== null) return;
    const sid = pickSocketId(e.clientX, e.clientY);
    if (sid !== null) {
      canvas.style.cursor = 'pointer';
      const built = game.getTowerAt(sid);
      if (built) {
        game.previewTowerRange(sid, built.towerId);
      } else {
        game.previewTowerRange(sid, 'arrow');
      }
    } else {
      canvas.style.cursor = 'default';
      game.hideRangePreview();
    }
  });

  // Expose deterministic handle for automated testing & inspection
  window.game = {
    state: {
      get stageId() {
        return game.stageId;
      },
      get screen() {
        return game.screen;
      },
      get score() {
        return game.kills * 100 + game.waveIndex * 250;
      },
      get lives() {
        return game.coreHp;
      },
      get gold() {
        return game.gold;
      },
      get wave() {
        return game.waveActive ? game.waveIndex + 1 : game.waveIndex;
      },
      get waveActive() {
        return game.waveActive;
      },
      get lowFx() {
        return game.lowFx;
      },
      get towersBuilt() {
        return game.getTowerCount();
      },
      get enemiesAlive() {
        return game.getEnemyCount();
      },
      get kills() {
        return game.kills;
      },
      get player() {
        return { ...activeStageConfig.corePos };
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds / 0.02));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        game.step(dt);
      }
    },
    pause() {
      game.paused = true;
      hud?.render(game.getHudSnapshot());
    },
    resume() {
      game.paused = false;
      hud?.render(game.getHudSnapshot());
    },
    startGame() {
      game.startGame();
    },
    selectStage(stageId: StageId) {
      hud?.closeStageModal();
      game.selectStage(stageId, true);
    },
    startWave() {
      game.startWave();
    },
    buildTower(socketId: number, towerId: TowerId) {
      return game.buildTower(socketId, towerId);
    },
    upgradeTower(socketId: number) {
      return game.upgradeTower(socketId);
    },
    sellTower(socketId: number) {
      return game.sellTower(socketId);
    },
    selectSocket(socketId: number | null) {
      game.selectSocket(socketId);
    },
    toggleLowFx() {
      return game.toggleLowFx();
    },
    restart() {
      game.restart();
    },
    getTowersInfo() {
      return game.getTowersInfo();
    },
    getEnemiesInfo() {
      return game.getEnemiesInfo();
    },
  };

  const timer = new THREE.Timer();
  const loop = (time: number): void => {
    requestAnimationFrame(loop);
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    game.step(dt);
    renderer.render(scene, camera);
  };
  requestAnimationFrame(loop);
}

void bootstrap();
