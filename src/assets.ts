import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

export type ModelKey =
  | 'spawn_gate'
  | 'lantern_gate'
  | 'plum_tree'
  | 'ice_crystal'
  | 'stone_lantern'
  | 'lake_pavilion'
  | 'lake_spawn_gate'
  | 'lake_core_gate'
  | 'lake_lantern_post'
  | 'jade_ice_shelf'
  | 'lake_pier_socket'
  | 'pass_cinnabar_gate'
  | 'pass_spawn_arch'
  | 'pass_plum_spray'
  | 'pass_lantern_post'
  | 'pass_pier_socket'
  | 'tower_arrow_1'
  | 'tower_arrow_2'
  | 'tower_arrow_3'
  | 'tower_frost_1'
  | 'tower_frost_2'
  | 'tower_frost_3'
  | 'tower_thunder_1'
  | 'tower_thunder_2'
  | 'tower_thunder_3'
  | 'tower_blade_1'
  | 'tower_blade_2'
  | 'tower_blade_3'
  | 'tower_bell_1'
  | 'tower_bell_2'
  | 'tower_bell_3'
  | 'enemy_scout'
  | 'enemy_shield'
  | 'enemy_mirror_shield'
  | 'enemy_swarm'
  | 'enemy_mist_beast'
  | 'enemy_boss'
  | 'enemy_gate_warden';

export interface TextureBundle {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

export interface GameAssets {
  models: Map<ModelKey, THREE.Group>;
  snowTex: TextureBundle;
  roadTex: TextureBundle;
  cliffTex: TextureBundle;
  darkTimberTex: TextureBundle;
  jadeIceTex: TextureBundle;
  passGraniteTex: TextureBundle;
  cinnabarLacquerTex: TextureBundle;
  charcoalTileTex: TextureBundle;
  waterNormalTex: THREE.Texture;
  mistPuffTex: THREE.Texture;
}

const MODEL_PATHS: Record<ModelKey, string> = {
  spawn_gate: 'assets/models/spawn_gate.glb',
  lantern_gate: 'assets/models/lantern_gate.glb',
  plum_tree: 'assets/models/plum_tree.glb',
  ice_crystal: 'assets/models/ice_crystal.glb',
  stone_lantern: 'assets/models/stone_lantern.glb',
  lake_pavilion: 'assets/models/lake_pavilion.glb',
  lake_spawn_gate: 'assets/models/lake_spawn_gate.glb',
  lake_core_gate: 'assets/models/lake_core_gate.glb',
  lake_lantern_post: 'assets/models/lake_lantern_post.glb',
  jade_ice_shelf: 'assets/models/jade_ice_shelf.glb',
  lake_pier_socket: 'assets/models/lake_pier_socket.glb',
  pass_cinnabar_gate: 'assets/models/pass_cinnabar_gate.glb',
  pass_spawn_arch: 'assets/models/pass_spawn_arch.glb',
  pass_plum_spray: 'assets/models/pass_plum_spray.glb',
  pass_lantern_post: 'assets/models/pass_lantern_post.glb',
  pass_pier_socket: 'assets/models/pass_pier_socket.glb',
  tower_arrow_1: 'assets/models/tower_arrow_1.glb',
  tower_arrow_2: 'assets/models/tower_arrow_2.glb',
  tower_arrow_3: 'assets/models/tower_arrow_3.glb',
  tower_frost_1: 'assets/models/tower_frost_1.glb',
  tower_frost_2: 'assets/models/tower_frost_2.glb',
  tower_frost_3: 'assets/models/tower_frost_3.glb',
  tower_thunder_1: 'assets/models/tower_thunder_1.glb',
  tower_thunder_2: 'assets/models/tower_thunder_2.glb',
  tower_thunder_3: 'assets/models/tower_thunder_3.glb',
  tower_blade_1: 'assets/models/tower_blade_1.glb',
  tower_blade_2: 'assets/models/tower_blade_2.glb',
  tower_blade_3: 'assets/models/tower_blade_3.glb',
  tower_bell_1: 'assets/models/tower_bell_1.glb',
  tower_bell_2: 'assets/models/tower_bell_2.glb',
  tower_bell_3: 'assets/models/tower_bell_3.glb',
  enemy_scout: 'assets/models/enemy_scout.glb',
  enemy_shield: 'assets/models/enemy_shield.glb',
  enemy_mirror_shield: 'assets/models/enemy_mirror_shield.glb',
  enemy_swarm: 'assets/models/enemy_swarm.glb',
  enemy_mist_beast: 'assets/models/enemy_mist_beast.glb',
  enemy_boss: 'assets/models/enemy_boss.glb',
  enemy_gate_warden: 'assets/models/enemy_gate_warden.glb',
};

function configureTex(tex: THREE.Texture, repeatX: number, repeatY: number, isColor: boolean): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function loadTextureBundle(
  loader: THREE.TextureLoader,
  stem: string,
  rx: number,
  ry: number
): Promise<TextureBundle> {
  const [map, normalMap, roughnessMap] = await Promise.all([
    loader.loadAsync(`assets/textures/${stem}.png`),
    loader.loadAsync(`assets/textures/${stem}_normal.png`),
    loader.loadAsync(`assets/textures/${stem}_roughness.png`),
  ]);
  return {
    map: configureTex(map, rx, ry, true),
    normalMap: configureTex(normalMap, rx, ry, false),
    roughnessMap: configureTex(roughnessMap, rx, ry, false),
  };
}

function normalizeGroundedModel(root: THREE.Group, deckObjectName?: string): THREE.Group {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    let anchorY = box.min.y;
    if (deckObjectName) {
      const deckObj = root.getObjectByName(deckObjectName);
      if (deckObj) {
        const deckBox = new THREE.Box3().setFromObject(deckObj);
        if (Number.isFinite(deckBox.max.y)) {
          anchorY = deckBox.max.y;
        }
      }
    }
    for (const child of root.children) {
      child.position.x -= cx;
      child.position.z -= cz;
      child.position.y -= anchorY;
    }
  }
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial && m.name.startsWith('MistFeatherMantle')) {
          m.transparent = true;
          m.opacity = 0.68;
          m.depthWrite = false;
          m.side = THREE.DoubleSide;
          obj.castShadow = false;
          m.needsUpdate = true;
        }
      }
    }
  });
  return root;
}

const LAKE_GLB_KEYS = new Set<ModelKey>([
  'lake_pavilion',
  'lake_spawn_gate',
  'lake_core_gate',
  'lake_lantern_post',
  'jade_ice_shelf',
  'lake_pier_socket',
]);

const PASS_GLB_KEYS = new Set<ModelKey>([
  'pass_cinnabar_gate',
  'pass_spawn_arch',
  'pass_plum_spray',
  'pass_lantern_post',
  'pass_pier_socket',
  'enemy_gate_warden',
]);

const DECK_ANCHOR_NAMES: Partial<Record<ModelKey, string>> = {
  lake_pavilion: 'PavilionDeck',
  lake_pier_socket: 'PierStoneCap',
  pass_pier_socket: 'SocketCap',
};

function applyLakePbrTextures(
  root: THREE.Group,
  darkTimberTex: TextureBundle,
  jadeIceTex: TextureBundle
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (mat.name.startsWith('DarkTimber')) {
        mat.map = darkTimberTex.map;
        mat.normalMap = darkTimberTex.normalMap;
        mat.normalScale.set(0.85, 0.85);
        mat.roughnessMap = darkTimberTex.roughnessMap;
        mat.color.setHex(0xcbd5e1);
        mat.roughness = 0.78;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith('JadeIce')) {
        mat.map = jadeIceTex.map;
        mat.normalMap = jadeIceTex.normalMap;
        mat.normalScale.set(0.95, 0.95);
        mat.roughnessMap = jadeIceTex.roughnessMap;
        mat.color.setHex(0xbbe8e8);
        mat.roughness = 0.34;
        mat.metalness = 0.08;
        mat.needsUpdate = true;
      }
    }
  });
}

function applyPassPbrTextures(
  root: THREE.Group,
  passGraniteTex: TextureBundle,
  cinnabarLacquerTex: TextureBundle,
  charcoalTileTex: TextureBundle,
  darkTimberTex: TextureBundle
): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      if (mat.name.startsWith('PassGranite')) {
        mat.map = passGraniteTex.map;
        mat.normalMap = passGraniteTex.normalMap;
        mat.normalScale.set(0.95, 0.95);
        mat.roughnessMap = passGraniteTex.roughnessMap;
        mat.color.setHex(0xd2dce6);
        mat.roughness = 0.84;
        mat.metalness = 0.04;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith('CinnabarLacquer')) {
        mat.map = cinnabarLacquerTex.map;
        mat.normalMap = cinnabarLacquerTex.normalMap;
        mat.normalScale.set(0.75, 0.75);
        mat.roughnessMap = cinnabarLacquerTex.roughnessMap;
        mat.color.setHex(0xffffff);
        mat.roughness = 0.44;
        mat.metalness = 0.06;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith('CharcoalTile')) {
        mat.map = charcoalTileTex.map;
        mat.normalMap = charcoalTileTex.normalMap;
        mat.normalScale.set(1.05, 1.05);
        mat.roughnessMap = charcoalTileTex.roughnessMap;
        mat.color.setHex(0xd8e0e8);
        mat.roughness = 0.68;
        mat.metalness = 0.08;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith('DarkTimber')) {
        mat.map = darkTimberTex.map;
        mat.normalMap = darkTimberTex.normalMap;
        mat.normalScale.set(0.85, 0.85);
        mat.roughnessMap = darkTimberTex.roughnessMap;
        mat.color.setHex(0xb8c0cc);
        mat.roughness = 0.76;
        mat.needsUpdate = true;
      } else if (mat.name.startsWith('SnowShoulder')) {
        mat.color.setHex(0xdfe7f2);
        mat.roughness = 0.88;
        mat.metalness = 0.01;
        mat.needsUpdate = true;
      }
    }
  });
}

export async function loadAllAssets(): Promise<GameAssets> {
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const [
    snowTex,
    roadTex,
    cliffTex,
    darkTimberTex,
    jadeIceTex,
    passGraniteTex,
    cinnabarLacquerTex,
    charcoalTileTex,
    waterNormalRaw,
    mistPuffRaw,
  ] = await Promise.all([
    loadTextureBundle(texLoader, 'snow_ground', 6, 5),
    loadTextureBundle(texLoader, 'stone_road', 1, 1),
    loadTextureBundle(texLoader, 'cliff_ice', 3, 2),
    loadTextureBundle(texLoader, 'dark_timber', 1, 1),
    loadTextureBundle(texLoader, 'jade_ice', 2, 2),
    loadTextureBundle(texLoader, 'pass_granite', 1, 1),
    loadTextureBundle(texLoader, 'cinnabar_lacquer', 1, 1),
    loadTextureBundle(texLoader, 'charcoal_tile', 1, 1),
    texLoader.loadAsync('assets/textures/lake_water_normal.png'),
    texLoader.loadAsync('assets/textures/mist_puff.png'),
  ]);

  const waterNormalTex = configureTex(waterNormalRaw, 7, 6, false);
  const mistPuffTex = mistPuffRaw;
  mistPuffTex.colorSpace = THREE.SRGBColorSpace;
  mistPuffTex.needsUpdate = true;

  const modelEntries = await Promise.all(
    (Object.entries(MODEL_PATHS) as [ModelKey, string][]).map(async ([key, path]) => {
      try {
        const gltf = await gltfLoader.loadAsync(path);
        const group = new THREE.Group();
        group.add(gltf.scene);
        normalizeGroundedModel(group, DECK_ANCHOR_NAMES[key]);
        if (LAKE_GLB_KEYS.has(key)) {
          applyLakePbrTextures(group, darkTimberTex, jadeIceTex);
        } else if (PASS_GLB_KEYS.has(key)) {
          applyPassPbrTextures(group, passGraniteTex, cinnabarLacquerTex, charcoalTileTex, darkTimberTex);
        }
        return [key, group] as const;
      } catch {
        const fallback = new THREE.Group();
        const mesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.6, 1.4, 6),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 })
        );
        mesh.position.y = 0.7;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        fallback.add(mesh);
        return [key, fallback] as const;
      }
    })
  );

  const models = new Map<ModelKey, THREE.Group>(modelEntries);

  return {
    models,
    snowTex,
    roadTex,
    cliffTex,
    darkTimberTex,
    jadeIceTex,
    passGraniteTex,
    cinnabarLacquerTex,
    charcoalTileTex,
    waterNormalTex,
    mistPuffTex,
  };
}

export function instantiateModel(assets: GameAssets, key: ModelKey, scale = 1): THREE.Group {
  const template = assets.models.get(key);
  if (!template) return new THREE.Group();
  const cloned = cloneSkeleton(template) as THREE.Group;
  cloned.scale.setScalar(scale);
  return cloned;
}
