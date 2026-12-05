import * as THREE from 'three';
import { BUILD_SOCKETS, PATH_WAYPOINTS } from './config';
import { GameAssets, instantiateModel } from './assets';
import { LaneId } from './types';

export interface SocketVisual {
  id: number;
  root: THREE.Group;
  hitMesh: THREE.Mesh;
  runeRing: THREE.Mesh;
  runeMat: THREE.MeshBasicMaterial;
  towerGroup: THREE.Group | null;
  deckY: number;
  towerMountY: number;
  rangePreviewY: number;
}

export interface StageWorld {
  group: THREE.Group;
  sockets: SocketVisual[];
  socketHitMeshes: THREE.Object3D[];
  corePointLight: THREE.PointLight;
  update(dt: number, elapsed: number): void;
  setLowFx(enabled: boolean): void;
  setActiveLanes(lanes: LaneId[]): void;
  getPathLength(lane: LaneId): number;
  samplePath(t: number, lane: LaneId, outPos: THREE.Vector3, outTan: THREE.Vector3): void;
  getSocketBaseY(socketId: number): number;
  dispose(): void;
}

export type DioramaWorld = StageWorld;

function createSoftSnowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(220, 240, 255, 0.75)');
  grad.addColorStop(1, 'rgba(200, 230, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(95, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x0c172c) },
      uMid: { value: new THREE.Color(0x1b3052) },
      uHorizon: { value: new THREE.Color(0x364f78) },
      uWarmGlow: { value: new THREE.Color(0x6b4b5c) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uWarmGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.45, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.2, 0.9, vDir.x) * smoothstep(0.7, 0.42, h);
        col = mix(col, uWarmGlow, eastWarm * 0.32);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Smooth heightfield derived from path waypoints & sockets so terraces blend cleanly
 * without jagged vertical overlaps.
 */
export function sampleTerrainHeight(x: number, z: number): number {
  const anchors: { x: number; y: number; z: number; w: number }[] = [
    ...PATH_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.4 })),
    ...BUILD_SOCKETS.map((s) => ({ x: s.x, y: s.y, z: s.z, w: 1.8 })),
    { x: -13, y: 1.8, z: -10, w: 1.0 },
    { x: 11, y: 0.0, z: 7, w: 1.2 },
  ];
  let sumW = 0;
  let sumY = 0;
  for (const a of anchors) {
    const dx = x - a.x;
    const dz = z - a.z;
    const d2 = dx * dx + dz * dz + 0.35;
    const weight = a.w / (d2 * d2);
    sumW += weight;
    sumY += weight * a.y;
  }
  return sumW > 0 ? sumY / sumW : 0;
}

function buildTerrainAndCliffs(assets: GameAssets, curve: THREE.CatmullRomCurve3): THREE.Group {
  const g = new THREE.Group();
  const width = 30;
  const depth = 23;
  const segX = 56;
  const segZ = 44;

  // Pre-sample path points for clean roadbed carving
  const pathSamples: THREE.Vector3[] = [];
  for (let i = 0; i <= 140; i++) {
    pathSamples.push(curve.getPointAt(i / 140));
  }

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = sampleTerrainHeight(x, z);

    // Depress snow slightly directly under the stone roadbed so road slabs sit cleanly proud above snow
    let minD2 = 999;
    for (const p of pathSamples) {
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) minD2 = d2;
    }
    const dist = Math.sqrt(minD2);
    if (dist < 1.55) {
      const factor = Math.max(0, 1 - dist / 1.55);
      y -= factor * 0.28;
    }

    const edgeDist = Math.max(Math.abs(x) / 15, Math.abs(z) / 11.5);
    if (edgeDist > 0.88) {
      y -= (edgeDist - 0.88) * 1.4;
    }
    pos.setY(i, y);
  }
  geo.computeVertexNormals();

  const snowMat = new THREE.MeshStandardMaterial({
    map: assets.snowTex.map,
    normalMap: assets.snowTex.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughnessMap: assets.snowTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.03,
    color: 0xd4e4f4,
  });

  const terrainMesh = new THREE.Mesh(geo, snowMat);
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);

  // Diorama icy rock plinth skirt underneath the snow plateau
  const cliffGeo = new THREE.BoxGeometry(width + 0.4, 5.2, depth + 0.4, 16, 2, 12);
  const cPos = cliffGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    if (y > 0) {
      cPos.setY(i, sampleTerrainHeight(x, z) - 0.52);
    } else {
      cPos.setY(i, -4.6);
      cPos.setX(i, x * 0.92);
      cPos.setZ(i, z * 0.92);
    }
  }
  cliffGeo.computeVertexNormals();

  const cliffMat = new THREE.MeshStandardMaterial({
    map: assets.cliffTex.map,
    normalMap: assets.cliffTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: assets.cliffTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.08,
    color: 0x8bb6da,
  });
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  cliffMesh.receiveShadow = true;
  cliffMesh.castShadow = true;
  g.add(cliffMesh);

  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.65, depth * 0.94),
    new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.6, metalness: 0.2 })
  );
  baseSlab.position.y = -4.85;
  baseSlab.receiveShadow = true;
  g.add(baseSlab);

  return g;
}

function buildWindingStoneRoad(assets: GameAssets, curve: THREE.CatmullRomCurve3): THREE.Group {
  const g = new THREE.Group();
  const samples = 150;
  const halfW = 1.14;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const curbPos: number[] = [];
  const curbIdx: number[] = [];

  const totalLen = curve.getLength();
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const lx = pt.x - right.x * halfW;
    const lz = pt.z - right.z * halfW;
    const rx = pt.x + right.x * halfW;
    const rz = pt.z + right.z * halfW;
    const baseY = Math.max(
      sampleTerrainHeight(pt.x, pt.z),
      sampleTerrainHeight(lx, lz),
      sampleTerrainHeight(rx, rz)
    );
    const roadY = baseY + 0.14;

    positions.push(lx, roadY, lz, rx, roadY, rz);
    const vCoord = (t * totalLen) / 2.2;
    uvs.push(0, vCoord, 1, vCoord);

    if (i < samples) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }

    // Raised stone curbs & skirts on both flanks for crisp road causeway silhouette
    for (const side of [-1, 1]) {
      const cIn = halfW * side;
      const cOut = (halfW + 0.20) * side;
      const p1x = pt.x + right.x * cIn;
      const p1z = pt.z + right.z * cIn;
      const p2x = pt.x + right.x * cOut;
      const p2z = pt.z + right.z * cOut;
      curbPos.push(p1x, roadY + 0.08, p1z, p2x, roadY - 0.30, p2z);
    }
    if (i < samples) {
      const lBase = i * 4;
      curbIdx.push(lBase, lBase + 4, lBase + 1, lBase + 1, lBase + 4, lBase + 5);
      const rBase = i * 4 + 2;
      curbIdx.push(rBase + 1, rBase + 5, rBase, rBase, rBase + 5, rBase + 4);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: assets.roadTex.map,
    normalMap: assets.roadTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: assets.roadTex.roughnessMap,
    roughness: 0.65,
    metalness: 0.08,
    color: 0x9aaec4,
  });

  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  g.add(roadMesh);

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
  curbGeo.setIndex(curbIdx);
  curbGeo.computeVertexNormals();
  const curbMesh = new THREE.Mesh(
    curbGeo,
    new THREE.MeshStandardMaterial({ color: 0x2c384b, roughness: 0.8, side: THREE.DoubleSide })
  );
  curbMesh.receiveShadow = true;
  curbMesh.castShadow = true;
  g.add(curbMesh);

  return g;
}

function buildBastionWalls(parent: THREE.Group): void {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x2b3648, roughness: 0.8 });
  const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const placements: [number, number, number, number][] = [
    [10.2, 0.0, 1.2, 3.4],
    [10.2, 0.0, 7.6, 3.4],
  ];
  for (const [x, y, z, len] of placements) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.25, len), wallMat);
    wall.position.set(x, y + 0.62, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    parent.add(wall);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, len + 0.12), roofCapMat);
    cap.position.set(x, y + 1.3, z);
    cap.receiveShadow = true;
    parent.add(cap);
  }
}

export function createDioramaWorld(scene: THREE.Scene, assets: GameAssets): DioramaWorld {
  const group = new THREE.Group();
  scene.add(group);

  // Sky & Fog
  scene.fog = new THREE.FogExp2(0x182740, 0.012);
  group.add(createSkyDome());

  // Lighting: balanced blue-hour moonlight + warm bastion hearth + crisp shadows
  const hemi = new THREE.HemisphereLight(0xa3cef5, 0x293b56, 1.45);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xdcebff, 2.35);
  sun.position.set(-15, 25, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 62;
  sun.shadow.camera.left = -17;
  sun.shadow.camera.right = 17;
  sun.shadow.camera.top = 15;
  sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -0.0006;
  sun.target.position.set(0, 0, -1);
  group.add(sun);
  group.add(sun.target);

  const rim = new THREE.DirectionalLight(0x67e8f9, 0.85);
  rim.position.set(16, 11, -18);
  group.add(rim);

  // Terrain & Winding Stone Road
  const curvePts = PATH_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  const pathCurve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.35);
  const pathLength = pathCurve.getLength();
  group.add(buildTerrainAndCliffs(assets, pathCurve));
  group.add(buildWindingStoneRoad(assets, pathCurve));
  buildBastionWalls(group);

  const haloTex = createSoftSnowTexture();

  // Distant Spawn Gate (North-West upper ridge)
  const spawnGate = instantiateModel(assets, 'spawn_gate', 1.12);
  const p0 = PATH_WAYPOINTS[0];
  spawnGate.position.set(p0.x - 0.35, sampleTerrainHeight(p0.x - 0.35, p0.z), p0.z);
  spawnGate.rotation.y = Math.PI * 0.5;
  group.add(spawnGate);

  const spawnPointLight = new THREE.PointLight(0x38bdf8, 14, 11, 1.5);
  spawnPointLight.position.set(p0.x + 0.5, p0.y + 1.8, p0.z);
  group.add(spawnPointLight);

  const spawnHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spawnHalo.scale.set(3.2, 3.2, 1);
  spawnHalo.position.set(p0.x - 0.2, p0.y + 1.4, p0.z);
  group.add(spawnHalo);

  // Warm Lantern Core Gate (South-East bastion)
  const coreGate = instantiateModel(assets, 'lantern_gate', 1.15);
  const pEnd = PATH_WAYPOINTS[PATH_WAYPOINTS.length - 1];
  coreGate.position.set(pEnd.x + 0.4, sampleTerrainHeight(pEnd.x + 0.4, pEnd.z), pEnd.z);
  coreGate.rotation.y = -Math.PI * 0.5;
  group.add(coreGate);

  const corePointLight = new THREE.PointLight(0xffad42, 28, 16, 1.45);
  corePointLight.position.set(pEnd.x - 0.7, pEnd.y + 2.2, pEnd.z);
  group.add(corePointLight);

  const coreHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreHalo.scale.set(4.5, 4.5, 1);
  coreHalo.position.set(pEnd.x + 0.1, pEnd.y + 2.1, pEnd.z);
  group.add(coreHalo);

  // Plum Trees (pink/plum blossoms framing cliffs without occluding sockets)
  const plumSpots: [number, number, number, number][] = [
    [-12.6, -9.2, 1.05, 0.3],
    [-12.2, -3.5, 0.95, 1.4],
    [-11.8, 4.8, 1.1, 2.2],
    [6.2, -8.5, 1.15, 0.8],
    [10.8, -6.4, 0.95, 2.5],
    [11.4, -1.6, 1.05, 1.1],
    [7.4, 7.6, 1.12, 0.5],
    [-6.6, 7.9, 1.0, 1.9],
    [-10.4, 8.2, 0.9, 2.8],
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const tree = instantiateModel(assets, 'plum_tree', s);
    tree.position.set(x, sampleTerrainHeight(x, z) - 0.05, z);
    tree.rotation.y = rotY;
    group.add(tree);
  }

  // Cyan Ice Crystals on cliff edges
  const crystalSpots: [number, number, number, number][] = [
    [-13.1, -6.5, 1.1, 0.4],
    [-9.2, -9.6, 0.95, 1.2],
    [1.8, -9.4, 1.05, 2.1],
    [11.8, -8.8, 1.15, 0.7],
    [12.4, 1.5, 0.9, 1.6],
    [-11.8, 1.2, 1.0, 2.4],
    [-4.5, 9.4, 0.85, 0.9],
  ];
  for (const [x, z, s, rotY] of crystalSpots) {
    const crystal = instantiateModel(assets, 'ice_crystal', s);
    crystal.position.set(x, sampleTerrainHeight(x, z) - 0.04, z);
    crystal.rotation.y = rotY;
    crystal.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = false; });
    group.add(crystal);
  }

  // Warm Road-Side Stone Lanterns
  const lanternSpots: [number, number][] = [
    [-5.4, -9.3],
    [1.2, -8.2],
    [5.8, -1.2],
    [-2.5, -0.3],
    [-4.8, 5.2],
    [4.9, 5.9],
  ];
  for (let i = 0; i < lanternSpots.length; i++) {
    const [x, z] = lanternSpots[i];
    const y = sampleTerrainHeight(x, z);
    const lantern = instantiateModel(assets, 'stone_lantern', 0.92);
    lantern.position.set(x, y, z);
    lantern.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = false; });
    group.add(lantern);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffb347,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(1.6, 1.6, 1);
    glow.position.set(x, y + 0.96, z);
    group.add(glow);
  }

  // 9 Clickable Build Sockets
  const sockets: SocketVisual[] = [];
  const socketHitMeshes: THREE.Object3D[] = [];
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.7,
    metalness: 0.15,
  });
  const rimStoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.6,
    metalness: 0.2,
  });

  for (const s of BUILD_SOCKETS) {
    const root = new THREE.Group();
    const groundY = sampleTerrainHeight(s.x, s.z);
    root.position.set(s.x, groundY, s.z);
    group.add(root);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.92, 0.22, 8), plinthMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.06, 8), rimStoneMat);
    trim.position.y = 0.24;
    trim.receiveShadow = true;
    root.add(trim);

    const runeMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.66, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.28;
    root.add(runeRing);

    // Forgiving invisible cylinder collider for crisp desktop & mobile tap selection
    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 1.35, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.68;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);

    sockets.push({
      id: s.id,
      root,
      hitMesh,
      runeRing,
      runeMat,
      towerGroup: null,
      deckY: groundY,
      towerMountY: 0.25,
      rangePreviewY: groundY + 0.31,
    });
    socketHitMeshes.push(hitMesh);
  }

  // Gentle Falling Snow Particles
  const snowCount = 440;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 34;
    snowPositions[i * 3 + 1] = Math.random() * 16 + 0.5;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowMat = new THREE.PointsMaterial({
    size: 0.34,
    map: createSoftSnowTexture(),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xe6f3ff,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // Main Lane Preview Markers near NW Spawn Gate (distinct diamond-chevron silhouette + ice-cyan tint)
  const mainLaneMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mainChev = new THREE.Shape();
  mainChev.moveTo(-0.34, -0.18);
  mainChev.lineTo(0, 0.22);
  mainChev.lineTo(0.34, -0.18);
  mainChev.lineTo(0.34, -0.02);
  mainChev.lineTo(0, 0.38);
  mainChev.lineTo(-0.34, -0.02);
  mainChev.closePath();
  const mainDia = new THREE.Shape();
  mainDia.moveTo(0, -0.24);
  mainDia.lineTo(0.14, -0.10);
  mainDia.lineTo(0, 0.04);
  mainDia.lineTo(-0.14, -0.10);
  mainDia.closePath();
  const mainMarkerGeo = new THREE.ShapeGeometry([mainChev, mainDia]);
  mainMarkerGeo.rotateX(-Math.PI / 2);

  const mainMarkers: THREE.Mesh[] = [];
  for (const frac of [0.05, 0.13, 0.22]) {
    const pt = pathCurve.getPointAt(frac);
    const tan = pathCurve.getTangentAt(frac).normalize();
    const m = new THREE.Mesh(mainMarkerGeo, mainLaneMat);
    const gy = sampleTerrainHeight(pt.x, pt.z) + 0.16;
    m.position.set(pt.x, gy, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    mainMarkers.push(m);
  }

  let activeMain = true;
  let activeSnowCount = snowCount;

  function setLowFx(enabled: boolean): void {
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    sun.castShadow = !enabled;
  }

  function setActiveLanes(lanes: LaneId[]): void {
    activeMain = lanes.length === 0 || lanes.includes(0);
  }

  function getPathLength(_lane: LaneId): number {
    return pathLength;
  }

  function samplePath(t: number, _lane: LaneId, outPos: THREE.Vector3, outTan: THREE.Vector3): void {
    const clamped = Math.max(0, Math.min(1, t));
    pathCurve.getPointAt(clamped, outPos);
    pathCurve.getTangentAt(clamped, outTan);
    outPos.y = sampleTerrainHeight(outPos.x, outPos.z) + 0.05;
  }

  function update(dt: number, elapsed: number): void {
    // Snow fall & gentle breeze
    const pos = snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = pos.getX(i) + Math.sin(elapsed * 0.8 + snowSeeds[i]) * dt * 0.55 + dt * 0.25;
      let y = pos.getY(i) - dt * (1.2 + (snowSeeds[i] % 0.7));
      let z = pos.getZ(i) + Math.cos(elapsed * 0.65 + snowSeeds[i]) * dt * 0.35;
      if (y < -0.5) {
        y = 16.0;
        x = (Math.random() - 0.5) * 34;
        z = (Math.random() - 0.5) * 28;
      }
      if (x > 17) x = -17;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;

    const mPulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
    mainLaneMat.opacity = activeMain ? 0.36 + mPulse * 0.34 : 0.16;
    for (let i = 0; i < mainMarkers.length; i++) {
      mainMarkers[i].scale.setScalar(activeMain ? 1.0 + 0.07 * Math.sin(elapsed * 3.8 - i * 0.7) : 0.9);
    }

    // Warm lantern flicker & icy gate shimmer
    corePointLight.intensity = 25 + Math.sin(elapsed * 4.2) * 2.2 + Math.sin(elapsed * 7.1) * 1.1;
    spawnPointLight.intensity = 11 + Math.sin(elapsed * 2.8) * 1.8;

    // Empty socket rune pulse
    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.52 + Math.sin(elapsed * 3.0 + s.id) * 0.24;
      }
    }
  }

  function dispose(): void {
    scene.remove(group);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose();
        }
      }
    });
  }

  return {
    group,
    sockets,
    socketHitMeshes,
    corePointLight,
    update,
    setLowFx,
    setActiveLanes,
    getPathLength,
    samplePath,
    getSocketBaseY: (socketId: number) => sockets[socketId]?.deckY ?? 0,
    dispose,
  };
}
