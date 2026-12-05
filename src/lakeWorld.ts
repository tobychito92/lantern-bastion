import * as THREE from 'three';
import {
  LAKE_MERGE_POINT,
  LAKE_NORTH_PRE_WAYPOINTS,
  LAKE_POST_WAYPOINTS,
  LAKE_SOCKETS,
  LAKE_SOUTH_PRE_WAYPOINTS,
} from './config';
import { GameAssets, instantiateModel } from './assets';
import { LaneId } from './types';
import { SocketVisual, StageWorld } from './world';

function createSoftSnowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(220, 242, 255, 0.72)');
  grad.addColorStop(1, 'rgba(200, 232, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLakeSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(95, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x071222) },
      uMid: { value: new THREE.Color(0x122844) },
      uHorizon: { value: new THREE.Color(0x284768) },
      uAmberGlow: { value: new THREE.Color(0x7c5348) },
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
        vec3 col = mix(uHorizon, uMid, smoothstep(0.46, 0.68, h));
        col = mix(col, uZenith, smoothstep(0.68, 0.98, h));
        float eastWarm = smoothstep(-0.1, 0.9, vDir.x) * smoothstep(0.68, 0.43, h);
        col = mix(col, uAmberGlow, eastWarm * 0.34);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

interface ShoreBlob {
  x: number;
  z: number;
  rx: number;
  rz: number;
  peakY: number;
}

const SHORE_BLOBS: ShoreBlob[] = [
  // North-West Ferry Bank (North Spawn)
  { x: -12.6, z: -8.0, rx: 4.2, rz: 3.4, peakY: 1.05 },
  { x: -10.5, z: -7.2, rx: 2.8, rz: 2.2, peakY: 0.44 },
  // South-West Shoal Bank (South Spawn)
  { x: -12.5, z: 5.8, rx: 4.1, rz: 3.6, peakY: 1.02 },
  { x: -10.4, z: 4.8, rx: 2.7, rz: 2.2, peakY: 0.44 },
  // Central Jade-Ice Shoal Island (visually separates the two bridges)
  { x: -5.6, z: -1.3, rx: 2.8, rz: 2.1, peakY: 0.68 },
  // East Harbor Bastion Bank (Core Gate)
  { x: 11.4, z: 4.2, rx: 3.8, rz: 4.4, peakY: 0.92 },
  { x: 9.6, z: 3.6, rx: 2.4, rz: 2.4, peakY: 0.44 },
  // Outer Scenic Corners
  { x: 10.8, z: -7.4, rx: 3.4, rz: 2.8, peakY: 0.85 },
  { x: -13.6, z: -1.4, rx: 2.5, rz: 3.2, peakY: 0.72 },
];

function sampleShoreHeight(x: number, z: number): number {
  let maxH = -1.25;
  const ridgeNoise =
    Math.sin(x * 0.95 + z * 0.65) * 0.11 +
    Math.cos(x * 1.85 - z * 1.55) * 0.06 +
    Math.sin(x * 3.1 + z * 2.7) * 0.025;
  for (const b of SHORE_BLOBS) {
    const dx = (x - b.x) / b.rx;
    const dz = (z - b.z) / b.rz;
    const r2 = dx * dx + dz * dz + ridgeNoise * 0.28;
    if (r2 < 1.35) {
      const falloff = Math.max(0, 1 - Math.max(0, r2) / 1.35);
      // Slight stepped terrace curve for shelf-like shore ledges
      const stepped = Math.pow(falloff, 0.78) + Math.sin(falloff * Math.PI * 3.0) * 0.04;
      const h = -1.25 + (b.peakY + 1.25) * THREE.MathUtils.clamp(stepped, 0, 1.05);
      if (h > maxH) maxH = h;
    }
  }
  return maxH;
}

function buildLakeBasinAndShores(assets: GameAssets): THREE.Group {
  const g = new THREE.Group();
  const width = 31.0;
  const depth = 23.4;

  // Underwater lake basin & sculpted shore heightfield
  const geo = new THREE.PlaneGeometry(width, depth, 72, 56);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    let y = sampleShoreHeight(x, z);
    // Keep platform rim slightly raised as a framed rocky lip around the diorama
    const edge = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
    if (edge > 0.94 && y < -0.15) {
      y = Math.max(y, -0.12 + (edge - 0.94) * 3.2);
    }
    pos.setY(i, y);
  }
  geo.computeVertexNormals();

  // Vertex color blending: underwater slate, jade ice bank slopes, crisp snow on top faces!
  const norm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cBed = new THREE.Color(0x0b1724);
  const cJade = new THREE.Color(0x46888d);
  const cSnow = new THREE.Color(0xd5e5f4);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = norm.getY(i);
    if (y < -0.45) {
      tmpCol.copy(cBed);
    } else if (y < -0.05) {
      const t = (y + 0.45) / 0.4;
      tmpCol.copy(cBed).lerp(cJade, t);
    } else {
      const snowBlend = THREE.MathUtils.smoothstep(ny, 0.72, 0.93) * THREE.MathUtils.smoothstep(y, 0.04, 0.36);
      tmpCol.copy(cJade).lerp(cSnow, snowBlend);
    }
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const shoreMat = new THREE.MeshStandardMaterial({
    map: assets.jadeIceTex.map,
    normalMap: assets.jadeIceTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: assets.jadeIceTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true,
  });
  const basinMesh = new THREE.Mesh(geo, shoreMat);
  basinMesh.receiveShadow = true;
  g.add(basinMesh);

  // Dark carved slate & timber diorama skirt frame underneath
  const skirtMat = new THREE.MeshStandardMaterial({
    map: assets.cliffTex.map,
    normalMap: assets.cliffTex.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0x3b4d63,
    roughness: 0.82,
    metalness: 0.12,
  });
  const skirtGeo = new THREE.BoxGeometry(width + 0.35, 3.6, depth + 0.35, 16, 1, 12);
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    if (y > 0) {
      const edge = Math.max(Math.abs(x) / (width * 0.5), Math.abs(z) / (depth * 0.5));
      const rimH = edge > 0.95 ? -0.14 : -1.35;
      sPos.setY(i, Math.max(rimH, sampleShoreHeight(x, z) - 0.18));
    } else {
      sPos.setY(i, -3.55);
      sPos.setX(i, x * 0.94);
      sPos.setZ(i, z * 0.94);
    }
  }
  skirtGeo.computeVertexNormals();
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.receiveShadow = true;
  skirtMesh.castShadow = true;
  g.add(skirtMesh);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.96, 0.55, depth * 0.96),
    new THREE.MeshStandardMaterial({ color: 0x111a2a, roughness: 0.55, metalness: 0.25 })
  );
  plinth.position.y = -3.75;
  plinth.receiveShadow = true;
  g.add(plinth);

  return g;
}

const MAX_SHADER_LANTERNS = 16;

function createMirrorLakeWater(
  assets: GameAssets,
  amberLanterns: THREE.Vector2[],
  jadeBeacons: THREE.Vector2[]
): { mesh: THREE.Mesh; uniforms: Record<string, THREE.IUniform> } {
  const w = 29.8;
  const d = 22.2;
  const geo = new THREE.PlaneGeometry(w, d, 72, 56);
  geo.rotateX(-Math.PI / 2);

  // Precompute shore proximity attribute for subtle ice rim / shallow jade tint
  const pos = geo.attributes.position;
  const depthAttr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const shoreY = sampleShoreHeight(x, z);
    depthAttr[i] = THREE.MathUtils.clamp(-0.35 - shoreY, 0, 1.2);
  }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depthAttr, 1));

  const paddedAmber: THREE.Vector2[] = [];
  for (let i = 0; i < MAX_SHADER_LANTERNS; i++) {
    paddedAmber.push(amberLanterns[i] ?? new THREE.Vector2(999, 999));
  }
  const paddedJade: THREE.Vector2[] = [
    jadeBeacons[0] ?? new THREE.Vector2(999, 999),
    jadeBeacons[1] ?? new THREE.Vector2(999, 999),
  ];

  const uniforms: Record<string, THREE.IUniform> = {
    uTime: { value: 0 },
    uNormalMap: { value: assets.waterNormalTex },
    uLanterns: { value: paddedAmber },
    uLanternCount: { value: Math.min(amberLanterns.length, MAX_SHADER_LANTERNS) },
    uJadeBeacons: { value: paddedJade },
    uCameraPos: { value: new THREE.Vector3(2, 22, 24) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      attribute float aDepth;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vDepth = aDepth;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec2 uLanterns[${MAX_SHADER_LANTERNS}];
      uniform int uLanternCount;
      uniform vec2 uJadeBeacons[2];
      uniform vec3 uCameraPos;

      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vDepth;

      void main() {
        // Dual calm ripple normal sampling
        vec2 uv1 = vUv * vec2(5.5, 4.2) + vec2(uTime * 0.014, uTime * 0.009);
        vec2 uv2 = vUv * vec2(8.0, 6.2) - vec2(uTime * 0.011, uTime * 0.016);
        vec3 n1 = texture2D(uNormalMap, uv1).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).xyz * 2.0 - 1.0;
        vec3 nrm = normalize(vec3((n1.x + n2.x) * 0.32, 1.0, (n1.y + n2.y) * 0.32));

        vec3 viewDir = normalize(uCameraPos - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, nrm), 0.0), 3.0);

        // Deep still mirror lake indigo-jade base + moonlit sky reflection
        vec3 deepWater = vec3(0.032, 0.075, 0.135);
        vec3 shallowJade = vec3(0.085, 0.215, 0.270);
        vec3 skyReflect = vec3(0.16, 0.28, 0.44);

        float shallowMix = 1.0 - smoothstep(0.02, 0.55, vDepth);
        vec3 col = mix(deepWater, shallowJade, shallowMix * 0.65);
        col = mix(col, skyReflect, clamp(fresnel * 0.68 + 0.08, 0.0, 0.72));

        // Subtle shore ice rim frost along shallow edges
        float rim = (1.0 - smoothstep(0.0, 0.14, vDepth)) * 0.42;
        col += vec3(0.45, 0.75, 0.85) * rim;

        // Warm amber reflection lanes beneath every bridge, pavilion & core lantern
        vec3 amberGlow = vec3(0.0);
        for (int i = 0; i < ${MAX_SHADER_LANTERNS}; i++) {
          if (i >= uLanternCount) break;
          vec2 lp = uLanterns[i];
          vec2 d = vWorldPos.xz - lp;
          // Elongated reflection lane stretching forward toward camera (+Z) with gentle ripple shimmer
          float rippleX = nrm.x * (0.48 + max(d.y, 0.0) * 0.22);
          float dx = d.x + rippleX;
          float laneWidth = 0.26 + max(d.y, 0.0) * 0.06;
          float colCore = exp(-(dx * dx) / (laneWidth * laneWidth));
          // Stretch more forward (+Z) than backward (-Z)
          float dzScaled = d.y > 0.0 ? d.y / 3.4 : d.y / 1.05;
          float colLen = exp(-(dzScaled * dzScaled));
          float shimmer = 0.76 + 0.24 * sin(d.y * 5.2 - uTime * 2.4 + nrm.z * 7.0);
          float poolGlow = exp(-(dot(d, d)) / 1.35) * 0.45;
          amberGlow += vec3(1.0, 0.64, 0.22) * (colCore * colLen * shimmer * 0.92 + poolGlow);
        }

        // Cool jade-cyan spawn beacon reflection
        vec3 jadeGlow = vec3(0.0);
        for (int j = 0; j < 2; j++) {
          vec2 jp = uJadeBeacons[j];
          vec2 d = vWorldPos.xz - jp;
          float dx = d.x + nrm.x * 0.42;
          float colCore = exp(-(dx * dx) / 0.16);
          float dzScaled = d.y > 0.0 ? d.y / 2.8 : d.y / 1.0;
          float colLen = exp(-(dzScaled * dzScaled));
          jadeGlow += vec3(0.22, 0.82, 0.92) * (colCore * colLen * 0.62 + exp(-dot(d, d) / 1.4) * 0.35);
        }

        col += amberGlow + jadeGlow;
        gl_FragColor = vec4(col, 0.96);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.32;
  mesh.receiveShadow = false;
  return { mesh, uniforms };
}

function createBeveledPlankGeometry(width: number, height: number, depth: number): THREE.BufferGeometry {
  // Extrude a chamfered rectangle profile across X so top/side plank edges catch light cleanly
  const hw = depth * 0.5;
  const hh = height * 0.5;
  const bev = 0.025;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + bev, -hh);
  shape.lineTo(hw - bev, -hh);
  shape.lineTo(hw, -hh + bev);
  shape.lineTo(hw, hh - bev);
  shape.lineTo(hw - bev, hh);
  shape.lineTo(-hw + bev, hh);
  shape.lineTo(-hw, hh - bev);
  shape.lineTo(-hw, -hh + bev);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.016,
    bevelSegments: 1,
  });
  // Center along Z then rotate so length runs along local X and width across local Z
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(Math.PI * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function buildTimberTrestleBridges(
  assets: GameAssets,
  curves: THREE.CatmullRomCurve3[]
): { group: THREE.Group; lanternCoords: THREE.Vector2[] } {
  const g = new THREE.Group();
  const lanternCoords: THREE.Vector2[] = [];

  const timberMat = new THREE.MeshStandardMaterial({
    map: assets.darkTimberTex.map,
    normalMap: assets.darkTimberTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: assets.darkTimberTex.roughnessMap,
    roughness: 0.80,
    metalness: 0.06,
    color: 0xbac6d4,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xa67c46,
    roughness: 0.36,
    metalness: 0.76,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xdcebf7,
    roughness: 0.86,
    metalness: 0.02,
  });

  const mergePt = new THREE.Vector3(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y, LAKE_MERGE_POINT.z);
  const up = new THREE.Vector3(0, 1, 0);

  const plankTransforms: THREE.Matrix4[] = [];
  const postTransforms: THREE.Matrix4[] = [];
  const capTransforms: THREE.Matrix4[] = [];
  const snowCapTransforms: THREE.Matrix4[] = [];
  const pilingTransforms: THREE.Matrix4[] = [];
  const collarTransforms: THREE.Matrix4[] = [];
  const crossTieTransforms: THREE.Matrix4[] = [];
  const railTransforms: THREE.Matrix4[] = [];

  const dummy = new THREE.Object3D();

  for (let cIdx = 0; cIdx < curves.length; cIdx++) {
    const curve = curves[cIdx];
    const len = curve.getLength();

    // 1. Individual beveled dark timber planks every ~0.41 units
    const plankStep = 0.41;
    const plankCount = Math.max(4, Math.floor(len / plankStep));
    for (let i = 0; i <= plankCount; i++) {
      const t = i / plankCount;
      const pt = curve.getPointAt(t);
      // Pavilion GLB already has its own grand octagonal beveled deck around LAKE_MERGE_POINT
      if (pt.distanceTo(mergePt) < 1.56) continue;

      const tan = curve.getTangentAt(t).normalize();
      const yaw = Math.atan2(tan.x, tan.z);
      const yJitter = ((i % 3) - 1) * 0.008;
      dummy.position.set(pt.x, pt.y - 0.06 + yJitter, pt.z);
      dummy.rotation.set(0, yaw + ((i % 2 === 0 ? 1 : -1) * 0.012), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      plankTransforms.push(dummy.matrix.clone());
    }

    // 2. Pilings, cross-tie joinery beams, rail posts, and continuous side rails every ~2.1 units
    const bayStep = 2.05;
    const bayCount = Math.max(2, Math.round(len / bayStep));
    const prevLeft = new THREE.Vector3();
    const prevRight = new THREE.Vector3();
    let hasPrev = false;

    for (let i = 0; i <= bayCount; i++) {
      const t = i / bayCount;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      const nearMerge = pt.distanceTo(mergePt) < 2.15;
      const onDryShore = sampleShoreHeight(pt.x, pt.z) > 0.25;

      const leftPos = pt.clone().addScaledVector(right, -1.10);
      const rightPos = pt.clone().addScaledVector(right, 1.10);

      if (!nearMerge) {
        // Transverse notched cross-tie beam under planks
        dummy.position.set(pt.x, pt.y - 0.16, pt.z);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crossTieTransforms.push(dummy.matrix.clone());

        // Submerged pilings + bronze water collars when over lake or shallow water
        if (!onDryShore) {
          for (const sidePos of [leftPos, rightPos]) {
            dummy.position.set(sidePos.x, -0.45, sidePos.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            pilingTransforms.push(dummy.matrix.clone());

            dummy.position.set(sidePos.x, -0.22, sidePos.z);
            dummy.rotation.set(0, yaw, 0);
            dummy.updateMatrix();
            collarTransforms.push(dummy.matrix.clone());
          }
        }

        // Rail posts with carved bronze cap and snow on top face
        for (const sidePos of [leftPos, rightPos]) {
          dummy.position.set(sidePos.x, pt.y + 0.16, sidePos.z);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          postTransforms.push(dummy.matrix.clone());

          dummy.position.set(sidePos.x, pt.y + 0.41, sidePos.z);
          dummy.updateMatrix();
          capTransforms.push(dummy.matrix.clone());

          dummy.position.set(sidePos.x, pt.y + 0.445, sidePos.z);
          dummy.updateMatrix();
          snowCapTransforms.push(dummy.matrix.clone());
        }

        // Handrail segments & longitudinal under-stringers between consecutive bays
        if (hasPrev) {
          for (const [a, b] of [
            [prevLeft, leftPos],
            [prevRight, rightPos],
          ]) {
            const segLen = a.distanceTo(b);
            if (segLen > 0.2 && segLen < 4.2) {
              const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
              const segDir = new THREE.Vector3().subVectors(b, a);
              const segYaw = Math.atan2(segDir.x, segDir.z);

              // Low handrail (doesn't hide enemy silhouettes)
              dummy.position.set(mid.x, mid.y + 0.29, mid.z);
              dummy.rotation.set(0, segYaw, 0);
              dummy.scale.set(1, 1, segLen);
              dummy.updateMatrix();
              railTransforms.push(dummy.matrix.clone());

              // Under-deck longitudinal stringer beam
              dummy.position.set(mid.x, mid.y - 0.14, mid.z);
              dummy.scale.set(1.4, 1.8, segLen);
              dummy.updateMatrix();
              railTransforms.push(dummy.matrix.clone());
            }
          }
        }
      }

      prevLeft.copy(leftPos);
      prevRight.copy(rightPos);
      hasPrev = !nearMerge;
    }

    // Place lantern posts at strategic scenic bays along each bridge curve
    const lanternFractions = cIdx < 2 ? [0.30, 0.66] : [0.58];
    for (const frac of lanternFractions) {
      const pt = curve.getPointAt(frac);
      const tan = curve.getTangentAt(frac).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();
      const sideSign = cIdx === 0 ? -1 : 1; // North outer bank, South outer bank
      const lp = pt.clone().addScaledVector(right, sideSign * 1.18);

      const post = instantiateModel(assets, 'lake_lantern_post', 0.96);
      post.position.set(lp.x, pt.y - 0.05, lp.z);
      post.rotation.y = Math.atan2(-right.x * sideSign, -right.z * sideSign);
      post.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = false;
      });
      g.add(post);

      lanternCoords.push(new THREE.Vector2(lp.x, lp.z));
    }
  }

  const addInstanced = (geo: THREE.BufferGeometry, mat: THREE.Material, matrices: THREE.Matrix4[], cast = true) => {
    if (matrices.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) {
      im.setMatrixAt(i, matrices[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast;
    im.receiveShadow = true;
    g.add(im);
  };

  addInstanced(createBeveledPlankGeometry(2.14, 0.11, 0.34), timberMat, plankTransforms, true);
  addInstanced(new THREE.BoxGeometry(2.58, 0.15, 0.16), timberMat, crossTieTransforms, true);
  addInstanced(new THREE.CylinderGeometry(0.10, 0.12, 1.85, 8), timberMat, pilingTransforms, true);
  addInstanced(new THREE.CylinderGeometry(0.135, 0.135, 0.10, 8), bronzeMat, collarTransforms, false);
  addInstanced(new THREE.BoxGeometry(0.13, 0.44, 0.13), timberMat, postTransforms, true);
  addInstanced(new THREE.BoxGeometry(0.16, 0.06, 0.16), bronzeMat, capTransforms, false);
  addInstanced(new THREE.BoxGeometry(0.13, 0.035, 0.13), snowMat, snowCapTransforms, false);
  addInstanced(new THREE.BoxGeometry(0.075, 0.065, 1.0), timberMat, railTransforms, true);

  return { group: g, lanternCoords };
}

export function createMirrorLakeWorld(scene: THREE.Scene, assets: GameAssets): StageWorld {
  const group = new THREE.Group();
  scene.add(group);

  // Restrained winter dusk atmospheric fog
  scene.fog = new THREE.FogExp2(0x112238, 0.011);
  group.add(createLakeSkyDome());

  // Blue-hour hemisphere + directional moon + cool rim light
  const hemi = new THREE.HemisphereLight(0x9dcaf2, 0x1d2f48, 1.48);
  group.add(hemi);

  const sun = new THREE.DirectionalLight(0xd8eaff, 2.3);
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
  sun.target.position.set(0, 0, 0);
  group.add(sun);
  group.add(sun.target);

  const rim = new THREE.DirectionalLight(0x5eead4, 0.78);
  rim.position.set(16, 11, -18);
  group.add(rim);

  // Build dual-lane bridge curves + shared post-merge causeway curve
  const northPreCurve = new THREE.CatmullRomCurve3(
    LAKE_NORTH_PRE_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.35
  );
  const southPreCurve = new THREE.CatmullRomCurve3(
    LAKE_SOUTH_PRE_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.35
  );
  const postCurve = new THREE.CatmullRomCurve3(
    LAKE_POST_WAYPOINTS.map((p) => new THREE.Vector3(p.x, p.y, p.z)),
    false,
    'centripetal',
    0.35
  );

  const northPreLen = northPreCurve.getLength();
  const southPreLen = southPreCurve.getLength();
  const postLen = postCurve.getLength();
  const laneLengths: [number, number] = [northPreLen + postLen, southPreLen + postLen];

  group.add(buildLakeBasinAndShores(assets));

  const { group: bridgeGroup, lanternCoords } = buildTimberTrestleBridges(assets, [
    northPreCurve,
    southPreCurve,
    postCurve,
  ]);
  group.add(bridgeGroup);

  const haloTex = createSoftSnowTexture();

  // Add warm lantern glow halos for each bridge lantern post
  for (const lc of lanternCoords) {
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffb347,
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glow.scale.set(1.85, 1.85, 1);
    glow.position.set(lc.x, 1.55, lc.y);
    group.add(glow);
  }

  // Two clearly separate Spawn Gates (North-West Ferry & South-West Shoal)
  const spawnPositions: [number, number, number][] = [
    [LAKE_NORTH_PRE_WAYPOINTS[0].x - 0.35, LAKE_NORTH_PRE_WAYPOINTS[0].y, LAKE_NORTH_PRE_WAYPOINTS[0].z],
    [LAKE_SOUTH_PRE_WAYPOINTS[0].x - 0.35, LAKE_SOUTH_PRE_WAYPOINTS[0].y, LAKE_SOUTH_PRE_WAYPOINTS[0].z],
  ];
  const spawnLights: THREE.PointLight[] = [];
  const jadeBeacons: THREE.Vector2[] = [];

  for (const [sx, sy, sz] of spawnPositions) {
    const sg = instantiateModel(assets, 'lake_spawn_gate', 1.05);
    sg.position.set(sx, sy - 0.05, sz);
    sg.rotation.y = Math.PI * 0.5;
    group.add(sg);

    const spl = new THREE.PointLight(0x38bdf8, 12, 10, 1.5);
    spl.position.set(sx + 0.5, sy + 1.65, sz);
    group.add(spl);
    spawnLights.push(spl);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.40,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(2.9, 2.9, 1);
    halo.position.set(sx + 0.2, sy + 1.4, sz);
    group.add(halo);

    jadeBeacons.push(new THREE.Vector2(sx + 0.6, sz));
  }

  // Merge Pavilion (匯心水榭) at LAKE_MERGE_POINT
  const pavilion = instantiateModel(assets, 'lake_pavilion', 1.06);
  pavilion.position.set(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y, LAKE_MERGE_POINT.z);
  pavilion.rotation.y = Math.atan2(
    LAKE_POST_WAYPOINTS[1].x - LAKE_MERGE_POINT.x,
    LAKE_POST_WAYPOINTS[1].z - LAKE_MERGE_POINT.z
  );
  group.add(pavilion);

  const pavilionLight = new THREE.PointLight(0xffb84d, 18, 13, 1.4);
  pavilionLight.position.set(LAKE_MERGE_POINT.x, LAKE_MERGE_POINT.y + 2.1, LAKE_MERGE_POINT.z);
  group.add(pavilionLight);

  // Register pavilion lanterns into water reflection shader
  lanternCoords.push(
    new THREE.Vector2(LAKE_MERGE_POINT.x - 1.2, LAKE_MERGE_POINT.z - 1.0),
    new THREE.Vector2(LAKE_MERGE_POINT.x + 1.2, LAKE_MERGE_POINT.z + 1.0),
    new THREE.Vector2(LAKE_MERGE_POINT.x - 1.0, LAKE_MERGE_POINT.z + 1.2)
  );

  // Warm Lantern Core Gate (East Harbor Bastion)
  const pEnd = LAKE_POST_WAYPOINTS[LAKE_POST_WAYPOINTS.length - 1];
  const coreGate = instantiateModel(assets, 'lake_core_gate', 1.12);
  coreGate.position.set(pEnd.x + 0.45, pEnd.y - 0.05, pEnd.z);
  coreGate.rotation.y = -Math.PI * 0.42;
  group.add(coreGate);

  const corePointLight = new THREE.PointLight(0xffad42, 14, 15, 1.45);
  corePointLight.position.set(pEnd.x - 1.15, pEnd.y + 2.35, pEnd.z);
  group.add(corePointLight);

  const coreHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffb347,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  coreHalo.scale.set(4.3, 4.3, 1);
  coreHalo.position.set(pEnd.x + 0.1, pEnd.y + 2.0, pEnd.z);
  group.add(coreHalo);

  lanternCoords.push(
    new THREE.Vector2(pEnd.x - 0.2, pEnd.z - 0.9),
    new THREE.Vector2(pEnd.x - 0.2, pEnd.z + 0.9)
  );

  // Still Dark Reflective Lake Water with Warm Amber Reflection Lanes
  const { mesh: waterMesh, uniforms: waterUniforms } = createMirrorLakeWater(
    assets,
    lanternCoords,
    jadeBeacons
  );
  group.add(waterMesh);

  // Sculpted Jade-Ice Shelves along shore edges & central shoal island (never blocking camera/sockets)
  const iceShelfSpots: [number, number, number, number][] = [
    [-6.2, -1.6, 1.08, 0.3],
    [-4.8, -0.8, 0.92, 2.4],
    [-11.8, -4.6, 1.02, 1.1],
    [-12.1, 2.8, 0.98, -0.8],
    [10.2, -5.8, 1.15, 1.7],
    [11.4, -0.5, 0.95, -2.1],
    [9.4, 7.6, 1.05, 0.5],
  ];
  for (const [x, z, s, rotY] of iceShelfSpots) {
    const shelf = instantiateModel(assets, 'jade_ice_shelf', s);
    shelf.position.set(x, -0.36, z);
    shelf.rotation.y = rotY;
    shelf.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    group.add(shelf);
  }

  // Winter Plum Trees & Cyan Crystals strictly on outer perimeter banks (zero socket occlusion)
  const plumSpots: [number, number, number, number][] = [
    [-13.4, -9.2, 1.02, 0.4],
    [-13.2, -1.2, 0.95, 1.7],
    [-13.0, 7.6, 1.05, 2.3],
    [11.4, -8.2, 1.08, 0.9],
    [12.2, 1.0, 0.98, 2.1],
    [11.6, 7.8, 1.04, 1.2],
  ];
  for (const [x, z, s, rotY] of plumSpots) {
    const tree = instantiateModel(assets, 'plum_tree', s);
    tree.position.set(x, Math.max(-0.25, sampleShoreHeight(x, z)) - 0.04, z);
    tree.rotation.y = rotY;
    group.add(tree);
  }

  const crystalSpots: [number, number, number, number][] = [
    [-6.5, -2.2, 0.85, 0.5],
    [-12.6, -6.2, 0.95, 1.4],
    [-12.4, 4.2, 0.92, 2.6],
    [10.8, -6.4, 1.0, 0.8],
    [11.8, 6.2, 0.88, 1.9],
  ];
  for (const [x, z, s, rotY] of crystalSpots) {
    const crys = instantiateModel(assets, 'ice_crystal', s);
    crys.position.set(x, Math.max(-0.25, sampleShoreHeight(x, z)) - 0.04, z);
    crys.rotation.y = rotY;
    crys.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = false;
    });
    group.add(crys);
  }

  // 8 Prominent Lake Pier Sockets (6 lane-exclusive + 2 shared near the merge pavilion)
  const sockets: SocketVisual[] = [];
  const socketHitMeshes: THREE.Object3D[] = [];
  const deckY = 0.52;

  for (const s of LAKE_SOCKETS) {
    const root = new THREE.Group();
    root.position.set(s.x, deckY, s.z);
    group.add(root);

    const pierModel = instantiateModel(assets, 'lake_pier_socket', 1.04);
    root.add(pierModel);

    // Subtle secondary glow ring + crisp primary cyan rune ring so empty sockets read immediately over dark water
    const runeMat = new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.68, 8), runeMat);
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.035;
    root.add(runeRing);

    // Subtle amber accent ring on the two shared-coverage merge sockets (id 6 & 7)
    if (s.id >= 6) {
      const sharedAccent = new THREE.Mesh(
        new THREE.RingGeometry(0.73, 0.82, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
        })
      );
      sharedAccent.rotation.x = -Math.PI / 2;
      sharedAccent.position.y = 0.03;
      root.add(sharedAccent);
    }

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 1.45, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 0.52;
    hitMesh.userData.socketId = s.id;
    root.add(hitMesh);

    sockets.push({
      id: s.id,
      root,
      hitMesh,
      runeRing,
      runeMat,
      towerGroup: null,
      deckY,
      towerMountY: 0.02,
      rangePreviewY: deckY + 0.06,
    });
    socketHitMeshes.push(hitMesh);
  }

  // Restrained Moving Fog Ribbons drifting softly above the lake surface
  interface MistPuff {
    mesh: THREE.Mesh;
    baseX: number;
    baseZ: number;
    speedX: number;
    phase: number;
    baseOpacity: number;
  }
  const mistPuffs: MistPuff[] = [];
  const mistGeo = new THREE.PlaneGeometry(5.6, 2.8);
  mistGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 20; i++) {
    const baseOpacity = 0.095 + (i % 4) * 0.022;
    const mat = new THREE.MeshBasicMaterial({
      map: assets.mistPuffTex,
      color: 0xcbe7ff,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(mistGeo, mat);
    const bx = -12 + ((i * 5.7) % 24);
    const bz = -8.5 + ((i * 3.9) % 17);
    mesh.position.set(bx, -0.22 + (i % 3) * 0.08, bz);
    mesh.rotation.y = (i * 0.43) % Math.PI;
    group.add(mesh);
    mistPuffs.push({
      mesh,
      baseX: bx,
      baseZ: bz,
      speedX: 0.24 + (i % 5) * 0.06,
      phase: i * 0.85,
      baseOpacity,
    });
  }

  // Gentle Falling Winter Snow
  const snowCount = 360;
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
    size: 0.30,
    map: haloTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xe6f3ff,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  group.add(snowPoints);

  // Distinct 3D Lane Preview Markers (North = pointed sky-cyan chevrons; South = twin-bar jade-emerald chevrons)
  const northLaneMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const northShape = new THREE.Shape();
  northShape.moveTo(-0.32, -0.18);
  northShape.lineTo(0, 0.24);
  northShape.lineTo(0.32, -0.18);
  northShape.lineTo(0.32, -0.02);
  northShape.lineTo(0, 0.40);
  northShape.lineTo(-0.32, -0.02);
  northShape.closePath();
  const northGeo = new THREE.ShapeGeometry(northShape);
  northGeo.rotateX(-Math.PI / 2);

  const northMarkers: THREE.Mesh[] = [];
  for (const frac of [0.10, 0.28, 0.48]) {
    const pt = northPreCurve.getPointAt(frac);
    const tan = northPreCurve.getTangentAt(frac).normalize();
    const m = new THREE.Mesh(northGeo, northLaneMat);
    m.position.set(pt.x, deckY + 0.045, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    northMarkers.push(m);
  }

  const southLaneMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  // Twin-bar diamond/bracket shape distinct from North single pointed chevron
  const southShape = new THREE.Shape();
  southShape.moveTo(-0.36, -0.16);
  southShape.lineTo(0.36, -0.16);
  southShape.lineTo(0.36, -0.04);
  southShape.lineTo(-0.36, -0.04);
  southShape.closePath();
  const southDiamond = new THREE.Shape();
  southDiamond.moveTo(0, 0.04);
  southDiamond.lineTo(0.28, 0.24);
  southDiamond.lineTo(0, 0.42);
  southDiamond.lineTo(-0.28, 0.24);
  southDiamond.closePath();
  const southBarGeo = new THREE.ShapeGeometry([southShape, southDiamond]);
  southBarGeo.rotateX(-Math.PI / 2);

  const southMarkers: THREE.Mesh[] = [];
  for (const frac of [0.10, 0.28, 0.48]) {
    const pt = southPreCurve.getPointAt(frac);
    const tan = southPreCurve.getTangentAt(frac).normalize();
    const m = new THREE.Mesh(southBarGeo, southLaneMat);
    m.position.set(pt.x, deckY + 0.045, pt.z);
    m.rotation.y = Math.atan2(tan.x, tan.z);
    group.add(m);
    southMarkers.push(m);
  }

  let activeNorth = true;
  let activeSouth = false;
  let lowFxEnabled = false;
  let activeSnowCount = snowCount;

  function setLowFx(enabled: boolean): void {
    lowFxEnabled = enabled;
    activeSnowCount = enabled ? Math.floor(snowCount * 0.25) : snowCount;
    snowGeo.setDrawRange(0, activeSnowCount);
    sun.castShadow = !enabled;
  }

  function setActiveLanes(lanes: LaneId[]): void {
    activeNorth = lanes.includes(0);
    activeSouth = lanes.includes(1);
  }

  function getPathLength(lane: LaneId): number {
    return lane === 1 ? laneLengths[1] : laneLengths[0];
  }

  function samplePath(t: number, lane: LaneId, outPos: THREE.Vector3, outTan: THREE.Vector3): void {
    const clamped = Math.max(0, Math.min(1, t));
    const preCurve = lane === 1 ? southPreCurve : northPreCurve;
    const preLen = lane === 1 ? southPreLen : northPreLen;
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
    outPos.y = deckY + 0.04;
  }

  function update(dt: number, elapsed: number): void {
    waterUniforms.uTime.value = elapsed;

    // Snow fall
    const pos = snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < activeSnowCount; i++) {
      let x = pos.getX(i) + Math.sin(elapsed * 0.75 + snowSeeds[i]) * dt * 0.45 + dt * 0.2;
      let y = pos.getY(i) - dt * (1.1 + (snowSeeds[i] % 0.6));
      let z = pos.getZ(i) + Math.cos(elapsed * 0.6 + snowSeeds[i]) * dt * 0.3;
      if (y < -0.4) {
        y = 16.0;
        x = (Math.random() - 0.5) * 34;
        z = (Math.random() - 0.5) * 28;
      }
      if (x > 17) x = -17;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;

    // Restrained moving fog drift (cut intensity slightly in low-FX)
    const mistScale = lowFxEnabled ? 0.5 : 1.0;
    for (const m of mistPuffs) {
      const span = 26;
      const dx = ((elapsed * m.speedX + m.baseX + 13) % span) - 13;
      m.mesh.position.x = dx;
      m.mesh.position.z = m.baseZ + Math.sin(elapsed * 0.28 + m.phase) * 0.65;
      const mat = m.mesh.material as THREE.MeshBasicMaterial;
      const edgeFade = 1.0 - THREE.MathUtils.smoothstep(Math.abs(dx), 9.5, 13.0);
      mat.opacity = m.baseOpacity * mistScale * (0.75 + 0.25 * Math.sin(elapsed * 0.6 + m.phase)) * edgeFade;
    }

    // Pulse lane preview markers for active/upcoming lanes
    const nPulse = 0.5 + 0.5 * Math.sin(elapsed * 4.2);
    northLaneMat.opacity = activeNorth ? 0.45 + nPulse * 0.42 : 0.16;
    southLaneMat.opacity = activeSouth ? 0.45 + nPulse * 0.42 : 0.16;
    for (let i = 0; i < northMarkers.length; i++) {
      northMarkers[i].scale.setScalar(activeNorth ? 1.0 + 0.08 * Math.sin(elapsed * 4.0 - i * 0.7) : 0.9);
    }
    for (let i = 0; i < southMarkers.length; i++) {
      southMarkers[i].scale.setScalar(activeSouth ? 1.0 + 0.08 * Math.sin(elapsed * 4.0 - i * 0.7) : 0.9);
    }

    // Warm lantern flicker & jade beacon shimmer
    corePointLight.intensity = 14 + Math.sin(elapsed * 4.0) * 1.6 + Math.sin(elapsed * 6.8) * 0.8;
    pavilionLight.intensity = 16.5 + Math.sin(elapsed * 3.5 + 1.0) * 1.4;
    for (let i = 0; i < spawnLights.length; i++) {
      spawnLights[i].intensity = 10.5 + Math.sin(elapsed * 2.6 + i) * 1.6;
    }

    // Empty socket rune pulse
    for (const s of sockets) {
      if (!s.towerGroup) {
        s.runeRing.rotation.z = elapsed * 0.55;
        s.runeMat.opacity = 0.62 + Math.sin(elapsed * 3.0 + s.id) * 0.26;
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
    getSocketBaseY: () => deckY,
    dispose,
  };
}
