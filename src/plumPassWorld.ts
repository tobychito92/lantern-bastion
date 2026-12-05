import * as THREE from 'three';
import {
  PASS_EAST_PRE_WAYPOINTS,
  PASS_MERGE_POINT,
  PASS_POST_WAYPOINTS,
  PASS_SOCKETS,
  PASS_WEST_PRE_WAYPOINTS,
} from './config';
import { GameAssets, instantiateModel } from './assets';
import { LaneId } from './types';
import { SocketVisual, StageWorld } from './world';

export interface PlumPassWorld extends StageWorld {
  setFlankWarningState(mode: 'dormant' | 'imminent' | 'active'): void;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(255, 232, 200, 0.72)');
  grad.addColorStop(1, 'rgba(255, 210, 160, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightSpillTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255, 185, 105, 0.65)');
  grad.addColorStop(0.55, 'rgba(255, 168, 82, 0.22)');
  grad.addColorStop(1, 'rgba(255, 150, 65, 0.0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(82, 0);
  ctx.lineTo(124, 128);
  ctx.lineTo(4, 128);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPassSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(95, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x0b1526) },
      uMid: { value: new THREE.Color(0x1b2c46) },
      uHorizon: { value: new THREE.Color(0x324662) },
      uAmberGlow: { value: new THREE.Color(0x7c453c) },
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
      uniform vec3 uAmberGlow;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.45, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.05, 0.92, vDir.x) * smoothstep(0.70, 0.42, h);
        col = mix(col, uAmberGlow, eastWarm * 0.38);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

const HEIGHT_ANCHORS: { x: number; y: number; z: number; w: number }[] = [
  ...PASS_EAST_PRE_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.7 })),
  ...PASS_WEST_PRE_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.8 })),
  ...PASS_POST_WAYPOINTS.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.8 })),
  ...PASS_SOCKETS.map((s) => ({ x: s.x, y: s.y, z: s.z, w: 1.9 })),
  // High rocky flanks around the Northern courtyard & Western ravine lips
  { x: -12.8, y: 2.35, z: -8.8, w: 1.3 },
  { x: -7.5, y: 2.25, z: -8.5, w: 1.2 },
  { x: 10.8, y: 1.85, z: -8.6, w: 1.2 },
  { x: 11.4, y: 1.35, z: -2.5, w: 1.1 },
  { x: -12.6, y: 1.85, z: 0.4, w: 1.1 },
  { x: -7.8, y: 1.55, z: 1.8, w: 1.0 },
  { x: -9.8, y: 1.75, z: 8.8, w: 1.2 },
  { x: -2.4, y: 1.45, z: 9.2, w: 1.2 },
  { x: 11.4, y: 0.12, z: 7.4, w: 1.2 },
];

function distToSegmentSq(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return (px - ax) * (px - ax) + (pz - az) * (pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  const cx = ax + dx * t;
  const cz = az + dz * t;
  return (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
}

function getWestRavineDistance(x: number, z: number): number {
  let minD2 = 999;
  for (let i = 0; i < PASS_WEST_PRE_WAYPOINTS.length - 1; i++) {
    const a = PASS_WEST_PRE_WAYPOINTS[i];
    const b = PASS_WEST_PRE_WAYPOINTS[i + 1];
    const d2 = distToSegmentSq(x, z, a.x, a.z, b.x, b.z);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

export function samplePassHeight(x: number, z: number): number {
  let sumW = 0;
  let sumY = 0;
  for (const a of HEIGHT_ANCHORS) {
    const dx = x - a.x;
    const dz = z - a.z;
    const d2 = dx * dx + dz * dz + 0.34;
    const weight = a.w / (d2 * d2);
    sumW += weight;
    sumY += weight * a.y;
  }
  let y = sumW > 0 ? sumY / sumW : 0;

  // Physically sculpt the sunken narrow Western Ravine gorge walls (x < 3.0, z > 2.2)
  if (x < 3.4 && z > 1.8) {
    const rDist = getWestRavineDistance(x, z);
    if (rDist > 1.25 && rDist < 3.3) {
      const bankFactor = Math.sin(((rDist - 1.25) / 2.05) * Math.PI);
      // Avoid raising walls directly over build sockets 3, 4, 5
      let nearSocket = false;
      for (const s of PASS_SOCKETS) {
        const sd2 = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z);
        if (sd2 < 3.6) {
          nearSocket = true;
          break;
        }
      }
      if (!nearSocket) {
        y += Math.max(0, bankFactor) * 0.62;
      }
    }
  }
  return y;
}

function buildPassTerrainAndCliffs(
  assets: GameAssets,
  curves: THREE.CatmullRomCurve3[],
  lanternCoords: THREE.Vector2[]
): THREE.Group {
  const g = new THREE.Group();
  const width = 30.8;
  const depth = 23.6;
  const segX = 68;
  const segZ = 54;

  const roadSamples: THREE.Vector3[] = [];
  for (const c of curves) {
    for (let i = 0; i <= 140; i++) {
      roadSamples.push(c.getPointAt(i / 140));
    }
  }

  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = samplePassHeight(x, z);

    // Depress snow cleanly under stone road slabs so road joints & stair treads stand proud without clipping
    let minD2 = 999;
    let nearestY = y;
    for (const p of roadSamples) {
      const dx = x - p.x;
      const dz = z - p.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < minD2) {
        minD2 = d2;
        nearestY = p.y;
      }
    }
    const dist = Math.sqrt(minD2);
    if (dist < 1.62) {
      const f = Math.max(0, 1 - dist / 1.62);
      const targetRoadBed = nearestY - 0.14;
      y = THREE.MathUtils.lerp(y, Math.min(y - 0.25, targetRoadBed), Math.pow(f, 0.65));
    }

    // Keep build socket pads clean and proud above surrounding snow
    for (const s of PASS_SOCKETS) {
      const sDist = Math.hypot(x - s.x, z - s.z);
      if (sDist < 1.45) {
        const sf = Math.max(0, 1 - sDist / 1.45);
        y = THREE.MathUtils.lerp(y, s.y - 0.04, Math.pow(sf, 0.7));
      }
    }

    const edgeDist = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
    if (edgeDist > 0.89) {
      y -= (edgeDist - 0.89) * 1.45;
    }
    pos.setY(i, y);
  }
  geo.computeVertexNormals();

  // Vertex color shading: slate-blue snow in shadow, pale apricot near lanterns, matte stone on steep slopes
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cSlateShadow = new THREE.Color(0x7c97b8);
  const cApricotSnow = new THREE.Color(0xf6dec8);
  const cDryStone = new THREE.Color(0x525e70);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);

    let warmFactor = 0;
    for (const lp of lanternCoords) {
      const dx = x - lp.x;
      const dz = z - lp.y;
      const d2 = dx * dx + dz * dz;
      warmFactor += Math.exp(-d2 / 8.5);
    }
    // Extra warm spill in front of the tall cinnabar gate on the right
    const gateDx = x - 8.8;
    const gateDz = z - 2.6;
    warmFactor += Math.exp(-(gateDx * gateDx + gateDz * gateDz) / 14.0) * 0.95;
    warmFactor = Math.min(1.0, warmFactor * 0.72);

    const snowColor = tmpCol.copy(cSlateShadow).lerp(cApricotSnow, warmFactor);
    const slopeBlend = THREE.MathUtils.smoothstep(ny, 0.62, 0.88);
    snowColor.lerp(cDryStone, 1.0 - slopeBlend);

    colors[i * 3] = snowColor.r;
    colors[i * 3 + 1] = snowColor.g;
    colors[i * 3 + 2] = snowColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    map: assets.snowTex.map,
    normalMap: assets.snowTex.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap: assets.snowTex.roughnessMap,
    roughness: 0.88,
    metalness: 0.01,
    vertexColors: true,
  });
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);

  // Matte dry-stone cliff plinth skirt underneath the mountain pass diorama
  const skirtGeo = new THREE.BoxGeometry(width + 0.35, 5.4, depth + 0.35, 16, 2, 12);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    if (y > 0) {
      sPos.setY(i, samplePassHeight(x, z) - 0.45);
    } else {
      sPos.setY(i, -4.5);
      sPos.setX(i, x * 0.93);
      sPos.setZ(i, z * 0.93);
    }
  }
  skirtGeo.computeVertexNormals();

  const skirtMat = new THREE.MeshStandardMaterial({
    map: assets.passGraniteTex.map,
    normalMap: assets.passGraniteTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: assets.passGraniteTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.04,
    color: 0x727f91,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  g.add(skirtMesh);

  const plinthBase = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.65, depth * 0.94),
    new THREE.MeshStandardMaterial({ color: 0x151b26, roughness: 0.68, metalness: 0.18 })
  );
  plinthBase.position.y = -4.75;
  plinthBase.receiveShadow = true;
  g.add(plinthBase);

  return g;
}

function buildSteppedStoneRoadsAndCourtyard(
  assets: GameAssets,
  eastCurve: THREE.CatmullRomCurve3,
  westCurve: THREE.CatmullRomCurve3,
  postCurve: THREE.CatmullRomCurve3
): THREE.Group {
  const g = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  const roadMat = new THREE.MeshStandardMaterial({
    map: assets.roadTex.map,
    normalMap: assets.roadTex.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: assets.roadTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    color: 0xa4b0be,
  });
  const graniteMat = new THREE.MeshStandardMaterial({
    map: assets.passGraniteTex.map,
    normalMap: assets.passGraniteTex.normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: assets.passGraniteTex.roughnessMap,
    roughness: 0.84,
    metalness: 0.04,
    color: 0x9aa6b5,
  });
  const timberMat = new THREE.MeshStandardMaterial({
    map: assets.darkTimberTex.map,
    normalMap: assets.darkTimberTex.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.78,
    metalness: 0.05,
    color: 0x9aa2b0,
  });
  const charcoalMat = new THREE.MeshStandardMaterial({
    map: assets.charcoalTileTex.map,
    normalMap: assets.charcoalTileTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughness: 0.68,
    metalness: 0.08,
    color: 0x9aa4b2,
  });
  const snowEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe6f2,
    roughness: 0.88,
    metalness: 0.01,
  });

  const stairMatrices: THREE.Matrix4[] = [];
  const jointMatrices: THREE.Matrix4[] = [];
  const railPostMatrices: THREE.Matrix4[] = [];
  const railBarMatrices: THREE.Matrix4[] = [];
  const snowEdgeMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  const curveSpecs: { curve: THREE.CatmullRomCurve3; halfW: number; isRavine: boolean }[] = [
    { curve: eastCurve, halfW: 1.08, isRavine: false },
    { curve: westCurve, halfW: 0.82, isRavine: true },
    { curve: postCurve, halfW: 1.24, isRavine: false },
  ];

  const mergePt = new THREE.Vector3(PASS_MERGE_POINT.x, PASS_MERGE_POINT.y, PASS_MERGE_POINT.z);

  for (const spec of curveSpecs) {
    const { curve, halfW, isRavine } = spec;
    const len = curve.getLength();
    const samples = Math.max(32, Math.round(len * 4.5));

    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const curbPos: number[] = [];
    const curbIdx: number[] = [];

    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      const lx = pt.x - right.x * halfW;
      const lz = pt.z - right.z * halfW;
      const rx = pt.x + right.x * halfW;
      const rz = pt.z + right.z * halfW;
      const roadY = pt.y + 0.09;

      positions.push(lx, roadY, lz, rx, roadY, rz);
      const vCoord = (t * len) / 2.0;
      uvs.push(0, vCoord, 1, vCoord);

      if (i < samples) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }

      // Raised dressed dry-stone curb & side skirt
      const curbOut = halfW + (isRavine ? 0.14 : 0.18);
      for (const side of [-1, 1]) {
        const p1x = pt.x + right.x * halfW * side;
        const p1z = pt.z + right.z * halfW * side;
        const p2x = pt.x + right.x * curbOut * side;
        const p2z = pt.z + right.z * curbOut * side;
        curbPos.push(p1x, roadY + 0.08, p1z, p2x, roadY - 0.34, p2z);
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
    const roadMesh = new THREE.Mesh(roadGeo, isRavine ? graniteMat : roadMat);
    roadMesh.receiveShadow = true;
    g.add(roadMesh);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    curbGeo.setIndex(curbIdx);
    curbGeo.computeVertexNormals();
    const curbMesh = new THREE.Mesh(
      curbGeo,
      new THREE.MeshStandardMaterial({ color: isRavine ? 0x323b4a : 0x3b4556, roughness: 0.84, side: THREE.DoubleSide })
    );
    curbMesh.castShadow = true;
    curbMesh.receiveShadow = true;
    g.add(curbMesh);

    // Instanced stone stair treads on descending ramps + masonry ramp joints along flat terraces
    const stepSpacing = 0.56;
    const stepCount = Math.max(4, Math.floor(len / stepSpacing));
    for (let i = 1; i < stepCount; i++) {
      const t = i / stepCount;
      const pt = curve.getPointAt(t);
      if (pt.distanceTo(mergePt) < 1.15 && !isRavine) continue;
      const tan = curve.getTangentAt(t).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      // Sloping sections get proud physical granite stair treads; flatter spans get stone ramp joints
      if (tan.y < -0.045) {
        dummy.position.set(pt.x, pt.y + 0.11, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(halfW * 1.9, 1.0, 1.0);
        dummy.updateMatrix();
        stairMatrices.push(dummy.matrix.clone());
      } else if (i % 2 === 0) {
        dummy.position.set(pt.x, pt.y + 0.098, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(halfW * 1.92, 1.0, 1.0);
        dummy.updateMatrix();
        jointMatrices.push(dummy.matrix.clone());
      }
    }

    // Lantern-trimmed railings & tactile snow edges along outer Eastern Front terrace drop-offs
    if (!isRavine) {
      const bayCount = Math.max(3, Math.round(len / 2.2));
      const prevOuter = new THREE.Vector3();
      let hasPrev = false;
      for (let i = 0; i <= bayCount; i++) {
        const t = i / bayCount;
        const pt = curve.getPointAt(t);
        if (pt.distanceTo(mergePt) < 1.45) {
          hasPrev = false;
          continue;
        }
        const tan = curve.getTangentAt(t).normalize();
        const right = new THREE.Vector3().crossVectors(tan, up).normalize();
        const yaw = Math.atan2(tan.x, tan.z);
        // Place low railing on the south/downslope side (+right) so it frames the terrace without blocking view
        const outer = pt.clone().addScaledVector(right, halfW + 0.08);
        dummy.position.set(outer.x, pt.y + 0.25, outer.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railPostMatrices.push(dummy.matrix.clone());

        dummy.position.set(outer.x, pt.y + 0.44, outer.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        snowEdgeMatrices.push(dummy.matrix.clone());

        if (hasPrev) {
          const segLen = prevOuter.distanceTo(outer);
          if (segLen > 0.25 && segLen < 3.5) {
            const mid = new THREE.Vector3().addVectors(prevOuter, outer).multiplyScalar(0.5);
            const dir = new THREE.Vector3().subVectors(outer, prevOuter);
            const pitch = Math.atan2(-dir.y, Math.hypot(dir.x, dir.z));
            const rYaw = Math.atan2(dir.x, dir.z);
            dummy.position.set(mid.x, mid.y + 0.35, mid.z);
            dummy.rotation.set(pitch, rYaw, 0);
            dummy.scale.set(1, 1, segLen);
            dummy.updateMatrix();
            railBarMatrices.push(dummy.matrix.clone());
          }
        }
        prevOuter.copy(outer);
        hasPrev = true;
      }
    }
  }

  // Merge courtyard stone plaza disc at PASS_MERGE_POINT
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.92, 0.24, 12), roadMat);
  plaza.position.set(PASS_MERGE_POINT.x, PASS_MERGE_POINT.y + 0.02, PASS_MERGE_POINT.z);
  plaza.receiveShadow = true;
  plaza.castShadow = true;
  g.add(plaza);

  // Two Handcrafted Dry-Stone Watch Pocket Battlement Walls + Charcoal Tile Coping + Snow Shoulders
  const wallPlacements: [number, number, number, number, number][] = [
    // [x, z, len, rotY, thickness]
    // First Dry-Stone Watch Pocket (around x: 7.8, z: -5.2)
    [9.6, -5.2, 3.6, 0.0, 0.62],
    [6.6, -8.2, 3.8, Math.PI * 0.45, 0.62],
    // Second Dry-Stone Watch Pocket (around x: -1.8, z: 0.5)
    [-4.3, 0.1, 3.0, 0.15, 0.56],
    [-1.4, 3.1, 2.2, Math.PI * 0.48, 0.54],
    // Cinnabar Gate Flanking Courtyard Wing Walls
    [10.4, -0.8, 3.2, 0.0, 0.70],
    [10.4, 6.2, 3.4, 0.0, 0.70],
    // Upper Northern Terrace Backdrop Wall
    [1.2, -10.3, 6.8, Math.PI * 0.5, 0.64],
  ];

  for (const [wx, wz, wlen, rotY, thick] of wallPlacements) {
    const wy = samplePassHeight(wx, wz);
    const wallGroup = new THREE.Group();
    wallGroup.position.set(wx, wy, wz);
    wallGroup.rotation.y = rotY;

    const stoneBody = new THREE.Mesh(new THREE.BoxGeometry(thick, 1.15, wlen), graniteMat);
    stoneBody.position.y = 0.52;
    stoneBody.castShadow = true;
    stoneBody.receiveShadow = true;
    wallGroup.add(stoneBody);

    // Charcoal-grey inclined tile coping on top of courtyard wall
    const tileCoping = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.24, 0.18, wlen + 0.16), charcoalMat);
    tileCoping.position.y = 1.16;
    tileCoping.castShadow = true;
    tileCoping.receiveShadow = true;
    wallGroup.add(tileCoping);

    // Tactile snow shoulder resting along the wall roof coping
    const wallSnow = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.12, 0.075, wlen + 0.04), snowEdgeMat);
    wallSnow.position.y = 1.28;
    wallSnow.receiveShadow = true;
    wallGroup.add(wallSnow);

    g.add(wallGroup);
  }

  const addInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], cast = true) => {
    if (mats.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) {
      im.setMatrixAt(i, mats[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    g.add(im);
  };

  addInstanced(new THREE.BoxGeometry(1.0, 0.10, 0.34), graniteMat, stairMatrices, true);
  addInstanced(new THREE.BoxGeometry(1.0, 0.05, 0.10), graniteMat, jointMatrices, false);
  addInstanced(new THREE.BoxGeometry(0.11, 0.38, 0.11), timberMat, railPostMatrices, true);
  addInstanced(new THREE.BoxGeometry(0.065, 0.065, 1.0), timberMat, railBarMatrices, true);
  addInstanced(new THREE.BoxGeometry(0.14, 0.045, 0.14), snowEdgeMat, snowEdgeMatrices, false);

  return g;
}

export function createPlumPassWorld(scene: THREE.Scene, assets: GameAssets): PlumPassWorld {
  const group = new THREE.Group();
  scene.add(group);

  scene.fog = new THREE.FogExp2(0x142034, 0.011);
  group.add(createPassSkyDome());

  // Balanced blue-hour lighting with crisp local ambient shadows on wood, bronze, and stone
  const hemi = new THREE.HemisphereLight(0xa4c8ec, 0x26354a, 1.38);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xdcebff, 2.28);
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
  sun.target.position.set(0, 0.3, -0.5);
  group.add(sun);
  group.add(sun.target);

  const rim = new THREE.DirectionalLight(0x7caad8, 0.65);
  rim.position.set(16, 11, -18);
  group.add(rim);

  // Build continuous 3D path curves
  const eastPreCurve = new THREE.CatmullRomCurve3(
    PASS_EAST_PRE_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.25
  );
  const westPreCurve = new THREE.CatmullRomCurve3(
    PASS_WEST_PRE_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.25
  );
  const postCurve = new THREE.CatmullRomCurve3(
    PASS_POST_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.25
  );

  const eastPreLen = eastPreCurve.getLength();
  const westPreLen = westPreCurve.getLength();
  const postLen = postCurve.getLength();
  const laneLengths: [number, number] = [eastPreLen + postLen, westPreLen + postLen];

  // Courtyard Lantern Positions (drive both physical lantern posts and pale-apricot snow vertex warmth!)
  const lanternSpots: [number, number, number][] = [
    [2.2, -9.2, 0.15],
    [8.6, -4.4, -0.5],
    [3.0, -4.4, 0.2],
    [-2.8, 1.4, 0.8],
    [4.4, 3.9, 0.0],
    [8.2, 4.1, 0.0],
  ];
  const lanternCoords = lanternSpots.map(([x, z]) => new THREE.Vector2(x, z));

  group.add(buildPassTerrainAndCliffs(assets, [eastPreCurve, westPreCurve, postCurve], lanternCoords));
  group.add(buildSteppedStoneRoadsAndCourtyard(assets, eastPreCurve, westPreCurve, postCurve));

  const glowTex = createSoftGlowTexture();

  // Place handcrafted Northern courtyard lantern posts + subtle pale-apricot halos
  for (const [lx, lz, rotY] of lanternSpots) {
    const ly = samplePassHeight(lx, lz);
    const post = instantiateModel(assets, 'pass_lantern_post', 0.96);
    post.position.set(lx, ly - 0.02, lz);
    post.rotation.y = rotY;
    group.add(post);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffc688,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(1.75, 1.75, 1);
    halo.position.set(lx, ly + 1.18, lz);
    group.add(halo);
  }

  // Eastern Upper Terrace Spawn Arch (lane: 0)
  const eastStart = PASS_EAST_PRE_WAYPOINTS[0];
  const eastArch = instantiateModel(assets, 'pass_spawn_arch', 1.05);
  eastArch.position.set(eastStart.x - 0.35, eastStart.y - 0.04, eastStart.z);
  eastArch.rotation.y = 0.08;
  group.add(eastArch);

  const eastLight = new THREE.PointLight(0x38bdf8, 10, 9, 1.5);
  eastLight.position.set(eastStart.x + 0.5, eastStart.y + 1.6, eastStart.z);
  group.add(eastLight);

  // Western Ravine Flank Arch + Permanent Visual Flank Warning Markers (lane: 1, activates Wave 3)
  const westStart = PASS_WEST_PRE_WAYPOINTS[0];
  const westArch = instantiateModel(assets, 'pass_spawn_arch', 0.94);
  westArch.position.set(westStart.x - 0.3, westStart.y - 0.04, westStart.z);
  westArch.rotation.y = -0.18;
  group.add(westArch);

  const flankLight = new THREE.PointLight(0xf97316, 12, 10, 1.5);
  flankLight.position.set(westStart.x + 0.8, westStart.y + 1.65, westStart.z);
  group.add(flankLight);

  const flankHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xf97316,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flankHalo = new THREE.Sprite(flankHaloMat);
  flankHalo.scale.set(2.9, 2.9, 1);
  flankHalo.position.set(westStart.x + 0.2, westStart.y + 1.35, westStart.z);
  group.add(flankHalo);

  // Glowing ground chevron path markers along the Western Ravine mouth so players NEVER suffer a surprise loss
  const flankChevronMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(-0.34, -0.22);
  chevronShape.lineTo(0, 0.14);
  chevronShape.lineTo(0.34, -0.22);
  chevronShape.lineTo(0.34, -0.02);
  chevronShape.lineTo(0, 0.34);
  chevronShape.lineTo(-0.34, -0.02);
  chevronShape.closePath();
  const chevronGeo = new THREE.ShapeGeometry(chevronShape);
  chevronGeo.rotateX(-Math.PI / 2);

  const chevronFracs = [0.10, 0.26, 0.44, 0.64];
  const flankChevrons: THREE.Mesh[] = [];
  for (const frac of chevronFracs) {
    const pt = westPreCurve.getPointAt(frac);
    const tan = westPreCurve.getTangentAt(frac).normalize();
    const chev = new THREE.Mesh(chevronGeo, flankChevronMat);
    chev.position.set(pt.x, pt.y + 0.125, pt.z);
    chev.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(chev);
    flankChevrons.push(chev);
  }

  // Tall Deep Cinnabar Gate on the Right (Core Gate) + Volumetric Warm Light Spill onto the Road
  const pEnd = PASS_POST_WAYPOINTS[PASS_POST_WAYPOINTS.length - 1];
  const coreGate = instantiateModel(assets, 'pass_cinnabar_gate', 1.12);
  coreGate.position.set(pEnd.x + 0.45, pEnd.y - 0.04, pEnd.z);
  coreGate.rotation.y = -0.28;
  group.add(coreGate);

  const corePointLight = new THREE.PointLight(0xffad42, 24, 15.5, 1.42);
  corePointLight.position.set(pEnd.x - 1.15, pEnd.y + 2.35, pEnd.z);
  group.add(corePointLight);

  // Subtle Courtyard Watch Pocket fill light
  const pocketWarmLight = new THREE.PointLight(0xffb86c, 9, 12, 1.5);
  pocketWarmLight.position.set(2.0, 2.5, -4.5);
  group.add(pocketWarmLight);

  // Volumetric-looking warm light beams spilling westward from the tall cinnabar gate onto the stone road
  const beamTex = createLightSpillTexture();
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xffba6a,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const bzOff of [-0.95, 0.95]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 4.2), beamMat);
    beam.position.set(pEnd.x - 1.7, pEnd.y + 1.35, pEnd.z + bzOff * 0.72);
    beam.rotation.order = 'YXZ';
    beam.rotation.y = -Math.PI * 0.5;
    beam.rotation.x = 0.78;
    group.add(beam);
  }

  // Road warm spill decal right in front of gate
  const roadSpill = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffb35c,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  roadSpill.scale.set(4.6, 4.6, 1);
  roadSpill.position.set(pEnd.x - 0.35, pEnd.y + 2.05, pEnd.z);
  group.add(roadSpill);

  // Sculpted Red Plum Twig Sprays (twig silhouettes, zero spheres, zero socket occlusion)
  const plumSpots: [number, number, number, number][] = [
    [-9.2, -7.8, 1.08, 0.35],
    [-4.8, -8.9, 0.96, 1.4],
    [7.8, -8.5, 1.12, -0.7],
    [11.3, -4.6, 1.05, -2.2],
    [-11.8, -0.8, 1.02, 0.9],
    [-9.6, 8.6, 1.08, 2.3],
    [-4.2, 8.9, 0.98, 1.7],
    [11.2, 6.8, 1.15, -1.3],
    [8.2, -1.6, 0.88, 0.6],
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const spray = instantiateModel(assets, 'pass_plum_spray', s);
    spray.position.set(x, samplePassHeight(x, z) - 0.06, z);
    spray.rotation.y = rotY;
    group.add(spray);
  }

  // 9 Distinct Dry-Stone Bastion Build Sockets
  const sockets: SocketVisual[] = [];
  const socketHitMeshes: THREE.Object3D[] = [];

  for (const s of PASS_SOCKETS) {
    const groundY = samplePassHeight(s.x, s.z);
    const root = new THREE.Group();
    root.position.set(s.x, groundY, s.z);
    group.add(root);

    const plinth = instantiateModel(assets, 'pass_pier_socket', 1.02);
    root.add(plinth);

    const runeMat = new THREE.MeshBasicMaterial({
      color: s.id === 4 || s.id === 5 ? 0xfb923c : s.id >= 6 ? 0xfbbf24 : 0x67e8f9,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.68, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.035;
    root.add(runeRing);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.20, 1.20, 1.45, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.55;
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
      towerMountY: 0.02,
      rangePreviewY: groundY + 0.06,
    });
    socketHitMeshes.push(hitMesh);
  }

  // Capped Winter Snow + Sparse Red Plum Petal Drift (300 particles total)
  const snowCount = 240;
  const snowPos = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 32;
    snowPos[i * 3 + 1] = Math.random() * 15 + 0.5;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 26;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({
      size: 0.28,
      map: glowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xe8eff8,
    })
  );
  group.add(snowPoints);

  const petalCount = 55;
  const petalPos = new Float32Array(petalCount * 3);
  const petalSeeds = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPos[i * 3] = (Math.random() - 0.5) * 28;
    petalPos[i * 3 + 1] = Math.random() * 11 + 0.8;
    petalPos[i * 3 + 2] = (Math.random() - 0.5) * 22;
    petalSeeds[i] = Math.random() * Math.PI * 2;
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(petalPos, 3));
  const petalPoints = new THREE.Points(
    petalGeo,
    new THREE.PointsMaterial({
      size: 0.22,
      map: glowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      color: 0xe11d48,
    })
  );
  group.add(petalPoints);

  // Distinct East Lane Stepped Bracket Markers (ice-cyan stepped silhouette vs West amber/crimson warning triangle chevrons)
  const eastLaneMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const eastBracket = new THREE.Shape();
  eastBracket.moveTo(-0.34, -0.14);
  eastBracket.lineTo(-0.12, -0.14);
  eastBracket.lineTo(-0.12, 0.08);
  eastBracket.lineTo(0.12, 0.08);
  eastBracket.lineTo(0.12, -0.14);
  eastBracket.lineTo(0.34, -0.14);
  eastBracket.lineTo(0.34, 0.24);
  eastBracket.lineTo(-0.34, 0.24);
  eastBracket.closePath();
  const eastTip = new THREE.Shape();
  eastTip.moveTo(-0.22, 0.28);
  eastTip.lineTo(0.22, 0.28);
  eastTip.lineTo(0.0, 0.48);
  eastTip.closePath();
  const eastMarkerGeo = new THREE.ShapeGeometry([eastBracket, eastTip]);
  eastMarkerGeo.rotateX(-Math.PI / 2);

  const eastMarkers: THREE.Mesh[] = [];
  for (const frac of [0.06, 0.16, 0.27]) {
    const pt = eastPreCurve.getPointAt(frac);
    const tan = eastPreCurve.getTangentAt(frac).normalize();
    const m = new THREE.Mesh(eastMarkerGeo, eastLaneMat);
    m.position.set(pt.x, pt.y + 0.115, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    eastMarkers.push(m);
  }

  let flankMode: 'dormant' | 'imminent' | 'active' = 'dormant';
  let activeEast = true;
  let activeWest = false;
  let activeSnowCount = snowCount;
  let activePetalCount = petalCount;

  function setLowFx(enabled: boolean): void {
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    activePetalCount = enabled ? Math.floor(petalCount * 0.3) : petalCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    petalGeo.setDrawRange(0, activePetalCount);
    sun.castShadow = !enabled;
  }

  function setActiveLanes(lanes: LaneId[]): void {
    activeEast = lanes.includes(0);
    activeWest = lanes.includes(1);
  }

  function setFlankWarningState(mode: 'dormant' | 'imminent' | 'active'): void {
    flankMode = mode;
    if (mode === 'dormant') {
      flankChevronMat.color.setHex(0xf59e0b);
      flankHaloMat.color.setHex(0xf59e0b);
      flankLight.color.setHex(0xf59e0b);
    } else {
      flankChevronMat.color.setHex(0xfb7185);
      flankHaloMat.color.setHex(0xf43f5e);
      flankLight.color.setHex(0xf43f5e);
    }
  }

  function getPathLength(lane: LaneId): number {
    return lane === 1 ? laneLengths[1] : laneLengths[0];
  }

  function samplePath(t: number, lane: LaneId, outPos: THREE.Vector3, outTan: THREE.Vector3): void {
    const clamped = Math.max(0, Math.min(1, t));
    const preCurve = lane === 1 ? westPreCurve : eastPreCurve;
    const preLen = lane === 1 ? westPreLen : eastPreLen;
    const totalLen = preLen + postLen;
    const dist = clamped * totalLen;

    if (dist <= preLen) {
      const u = preLen > 0 ? dist / preLen : 0;
      preCurve.getPointAt(u, outPos);
      preCurve.getTangentAt(u, outTan);
    } else {
      const u = postLen > 0 ? Math.min(1, (dist - preLen) / postLen) : 1;
      postCurve.getPointAt(u, outPos);
      postCurve.getTangentAt(u, outTan);
    }
    // Enemies walk physically on top of the continuous stepped geometry!
    outPos.y += 0.11;
  }

  function update(dt: number, elapsed: number): void {
    const sAttr = snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = sAttr.getX(i) + Math.sin(elapsed * 0.7 + snowSeeds[i]) * dt * 0.42 + dt * 0.18;
      let y = sAttr.getY(i) - dt * (1.05 + (snowSeeds[i] % 0.55));
      let z = sAttr.getZ(i) + Math.cos(elapsed * 0.55 + snowSeeds[i]) * dt * 0.28;
      if (y < -0.4) {
        y = 15.0;
        x = (Math.random() - 0.5) * 32;
        z = (Math.random() - 0.5) * 26;
      }
      if (x > 16) x = -16;
      sAttr.setXYZ(i, x, y, z);
    }
    sAttr.needsUpdate = true;

    const pAttr = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < activePetalCount; i++) {
      let x = pAttr.getX(i) + Math.sin(elapsed * 1.4 + petalSeeds[i]) * dt * 0.65 + dt * 0.35;
      let y = pAttr.getY(i) - dt * (0.75 + (petalSeeds[i] % 0.35));
      let z = pAttr.getZ(i) + Math.cos(elapsed * 1.1 + petalSeeds[i]) * dt * 0.45;
      if (y < 0.0) {
        y = 11.5;
        x = (Math.random() - 0.5) * 28;
        z = (Math.random() - 0.5) * 22;
      }
      if (x > 14) x = -14;
      pAttr.setXYZ(i, x, y, z);
    }
    pAttr.needsUpdate = true;

    // Warm cinnabar gate light flicker
    corePointLight.intensity = 22.5 + Math.sin(elapsed * 4.1) * 2.0 + Math.sin(elapsed * 6.9) * 0.9;
    eastLight.intensity = 9.5 + Math.sin(elapsed * 2.6) * 1.4;

    // East lane markers pulse when active
    const ePulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
    eastLaneMat.opacity = activeEast ? 0.38 + ePulse * 0.38 : 0.14;
    for (let i = 0; i < eastMarkers.length; i++) {
      eastMarkers[i].scale.setScalar(activeEast ? 1.0 + 0.06 * Math.sin(elapsed * 3.8 - i * 0.7) : 0.9);
    }

    // Flank warning pulse (subtle amber before W3, vivid pulsing coral-crimson on W3+)
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (flankMode === 'dormant' ? 2.4 : 5.2));
    if (flankMode === 'dormant') {
      flankChevronMat.opacity = 0.25 + pulse * 0.22;
      flankHaloMat.opacity = 0.26 + pulse * 0.16;
      flankLight.intensity = 7.5 + pulse * 3.0;
    } else if (flankMode === 'imminent') {
      flankChevronMat.opacity = 0.42 + pulse * 0.48;
      flankHaloMat.opacity = 0.45 + pulse * 0.32;
      flankLight.intensity = 13.0 + pulse * 6.0;
    } else {
      flankChevronMat.opacity = (activeWest ? 0.45 : 0.24) + pulse * 0.35;
      flankHaloMat.opacity = 0.38 + pulse * 0.22;
      flankLight.intensity = 12.0 + pulse * 4.0;
    }
    for (let i = 0; i < flankChevrons.length; i++) {
      const s = 1.0 + 0.08 * Math.sin(elapsed * 4.0 - i * 0.8);
      flankChevrons[i].scale.setScalar(s);
    }

    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.58 + Math.sin(elapsed * 3.0 + s.id) * 0.25;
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
    setFlankWarningState,
    getPathLength,
    samplePath,
    getSocketBaseY: (socketId: number) => sockets[socketId]?.deckY ?? 0,
    dispose,
  };
}
