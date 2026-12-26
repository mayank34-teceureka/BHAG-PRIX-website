import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { detectDeviceProfile } from '../../lib/deviceCapability';
import { buildJLNStadium } from './jlnStadiumBuilder';

export type CarLoadStatus = 'idle' | 'loading' | 'ready' | 'fallback';

declare global {
  interface Window {
    __BHAG_CAR_STATUS__?: CarLoadStatus;
  }
}

export interface MasterCanvasProps {
  scrollProgressRef: React.MutableRefObject<number>;
  onWebGLFail?: () => void;
}

const CORAL_HEX = 0xe4573d;
const CORAL_DARK_HEX = 0x4d0d07;
const CORAL_DIM_HEX = 0x7a2216;
const CAR_MATTE_HEX = 0x100504;
const BG_HEX = 0x050505;
const CAR_GLB_URL = '/assets/car/f1-car.glb';

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Deterministic PRNG for tunnel, dust, and burst buffers */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Dispose all textures attached to a material */
function disposeMaterialTextures(mat: THREE.Material): void {
  const record = mat as unknown as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const val = record[key];
    if (val instanceof THREE.Texture) {
      val.dispose();
    }
  }
}

/** Build the dark coral perspective tunnel used behind Ch 04 The Grid (0.52–0.70) */
function buildGridTunnel(detailScale: number): {
  group: THREE.Group;
  setOpacity: (op: number) => void;
  setProgress: (p: number, time: number) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'grid-perspective-tunnel';
  const rng = createRng(404100);

  const linePositions: number[] = [];
  const lineColors: number[] = [];
  const cCoral = new THREE.Color(CORAL_HEX);
  const cDark = new THREE.Color(CORAL_DARK_HEX);
  const cDim = new THREE.Color(CORAL_DIM_HEX);

  const pushSeg = (
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    col: THREE.Color,
    intensity: number,
  ): void => {
    linePositions.push(x0, y0, z0, x1, y1, z1);
    lineColors.push(
      col.r * intensity,
      col.g * intensity,
      col.b * intensity,
      col.r * intensity,
      col.g * intensity,
      col.b * intensity,
    );
  };

  // Receding perspective corridor rails & overhead gantry frames
  const depth = 160;
  const halfW = 14;
  const halfH = 8.5;

  // Longitudinal horizon rails
  const railXs = [-halfW, -halfW * 0.6, -halfW * 0.25, halfW * 0.25, halfW * 0.6, halfW];
  for (const rx of railXs) {
    const isEdge = Math.abs(rx) > halfW * 0.8;
    pushSeg(rx, -3.2, 20, rx, -3.2, -depth, isEdge ? cCoral : cDark, isEdge ? 0.55 : 0.45);
    if (isEdge) {
      pushSeg(rx, halfH, 20, rx, halfH, -depth, cDim, 0.38);
    }
  }

  // Repeated track crossbars / starting-grid boxes receding into dark horizon
  const frameCount = 24;
  for (let i = 0; i < frameCount; i++) {
    const z = 14 - (i / frameCount) * (depth + 14);
    const fade = 1 - i / frameCount;
    // Floor cross line
    pushSeg(-halfW, -3.2, z, halfW, -3.2, z, cDark, 0.5 * fade + 0.15);
    // Side vertical ticks every other frame
    if (i % 2 === 0) {
      pushSeg(-halfW, -3.2, z, -halfW, halfH, z, cDim, 0.32 * fade + 0.1);
      pushSeg(halfW, -3.2, z, halfW, halfH, z, cDim, 0.32 * fade + 0.1);
      pushSeg(-halfW, halfH, z, halfW, halfH, z, cDark, 0.28 * fade + 0.08);
    }
    // Staggered F1 starting box brackets
    const side = i % 2 === 0 ? -1 : 1;
    const bx = side * 3.8;
    pushSeg(bx - 1.4, -3.16, z, bx + 1.4, -3.16, z, cCoral, 0.48 * fade + 0.12);
    pushSeg(bx - 1.4, -3.16, z, bx - 1.4, -3.16, z + 2.2, cCoral, 0.4 * fade + 0.1);
    pushSeg(bx + 1.4, -3.16, z, bx + 1.4, -3.16, z + 2.2, cCoral, 0.4 * fade + 0.1);
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lineMesh = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lineMesh);

  // Subtle square-pixel corridor dust particles
  const pCount = Math.round(220 * detailScale);
  const pPos = new Float32Array(pCount * 3);
  const pSeed = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (rng() - 0.5) * 34;
    pPos[i * 3 + 1] = -3.0 + rng() * 14.0;
    pPos[i * 3 + 2] = 16 - rng() * 145;
    pSeed[i] = rng();
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1));

  const pUniforms = {
    uOpacity: { value: 0 },
    uTime: { value: 0 },
    uScrollOffset: { value: 0 },
    uPixelRatio: { value: 1 },
  };
  const pMat = new THREE.ShaderMaterial({
    uniforms: pUniforms,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uScrollOffset;
      uniform float uPixelRatio;
      varying float vFade;
      void main() {
        vec3 p = position;
        float span = 161.0;
        p.z = 16.0 - mod((16.0 - p.z) + uScrollOffset * 95.0, span);
        p.y += sin(uTime * 0.8 + aSeed * 12.0) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float depth = -mv.z;
        vFade = smoothstep(145.0, 22.0, depth) * smoothstep(2.0, 10.0, depth);
        gl_PointSize = clamp((1.6 + aSeed * 1.4) * uPixelRatio * (52.0 / max(4.0, depth)), 1.0, 5.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vFade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (max(abs(c.x), abs(c.y)) > 0.45) discard;
        float a = uOpacity * vFade * 0.65;
        if (a < 0.01) discard;
        gl_FragColor = vec4(0.894, 0.341, 0.239, a);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const pMesh = new THREE.Points(pGeo, pMat);
  pMesh.frustumCulled = false;
  group.add(pMesh);

  return {
    group,
    setOpacity: (op: number) => {
      lineMat.opacity = op;
      pUniforms.uOpacity.value = op;
      group.visible = op > 0.005;
    },
    setProgress: (p: number, time: number) => {
      const local = clamp01((p - 0.5) / 0.2);
      pUniforms.uTime.value = time;
      pUniforms.uScrollOffset.value = local;
      lineMesh.position.z = local * 28;
    },
    dispose: () => {
      lineGeo.dispose();
      lineMat.dispose();
      pGeo.dispose();
      pMat.dispose();
    },
  };
}

/** Build subtle floating coral pixel dust for Ch 05–08 (0.70–0.88) */
function buildAmbientDust(detailScale: number, pixelRatio: number): {
  points: THREE.Points;
  setState: (op: number, time: number) => void;
  dispose: () => void;
} {
  const rng = createRng(772344);
  const count = Math.round(190 * detailScale);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * 90;
    positions[i * 3 + 1] = (rng() - 0.5) * 46;
    positions[i * 3 + 2] = -20 - rng() * 65;
    seeds[i] = rng();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    uOpacity: { value: 0 },
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vShade;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.22 + aSeed * 17.0) * 2.2;
        p.y += cos(uTime * 0.18 + aSeed * 23.0) * 1.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vShade = 0.35 + 0.65 * aSeed;
        gl_PointSize = clamp((1.2 + aSeed * 1.6) * uPixelRatio * (65.0 / max(10.0, -mv.z)), 1.0, 5.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vShade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (max(abs(c.x), abs(c.y)) > 0.44) discard;
        vec3 col = mix(vec3(0.478, 0.133, 0.086), vec3(0.894, 0.341, 0.239), vShade);
        float a = uOpacity * vShade;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'ambient-coral-dust';
  points.frustumCulled = false;

  return {
    points,
    setState: (op: number, time: number) => {
      uniforms.uOpacity.value = op;
      uniforms.uTime.value = time;
      points.visible = op > 0.005;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Deterministic coral pixel burst for Ch 09 Lights Out (0.94–1.00) */
function buildLightsOutBurst(detailScale: number, pixelRatio: number): {
  points: THREE.Points;
  setBurst: (burst: number, opacity: number) => void;
  dispose: () => void;
} {
  const rng = createRng(992027);
  const count = Math.round(420 * detailScale);
  const positions = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const elev = (rng() - 0.22) * Math.PI * 0.72;
    const speed = 18 + rng() * 68;
    const dx = Math.cos(theta) * Math.cos(elev) * speed;
    const dy = Math.sin(elev) * speed * 0.65 + 4;
    const dz = Math.sin(theta) * Math.cos(elev) * speed;
    positions[i * 3] = dx * 0.04;
    positions[i * 3 + 1] = 8 + dy * 0.04;
    positions[i * 3 + 2] = dz * 0.04;
    dirs[i * 3] = dx;
    dirs[i * 3 + 1] = dy;
    dirs[i * 3 + 2] = dz;
    seeds[i] = rng();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aDir', new THREE.BufferAttribute(dirs, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    uBurst: { value: 0 },
    uOpacity: { value: 0 },
    uPixelRatio: { value: pixelRatio },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute vec3 aDir;
      attribute float aSeed;
      uniform float uBurst;
      uniform float uPixelRatio;
      varying float vAlpha;
      varying float vHot;
      void main() {
        float eased = 1.0 - pow(1.0 - uBurst, 2.4);
        vec3 p = position + aDir * eased;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float fade = smoothstep(0.0, 0.14, uBurst) * (1.0 - smoothstep(0.55, 1.0, uBurst) * 0.55);
        vAlpha = fade * (0.45 + 0.55 * aSeed);
        vHot = aSeed;
        gl_PointSize = clamp((1.8 + aSeed * 2.6) * uPixelRatio * (110.0 / max(12.0, -mv.z)), 1.0, 9.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vAlpha;
      varying float vHot;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (max(abs(c.x), abs(c.y)) > 0.45) discard;
        vec3 col = mix(vec3(0.894, 0.341, 0.239), vec3(1.0, 0.85, 0.768), smoothstep(0.75, 1.0, vHot));
        float a = vAlpha * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'lights-out-coral-burst';
  points.frustumCulled = false;

  return {
    points,
    setBurst: (burst: number, opacity: number) => {
      uniforms.uBurst.value = burst;
      uniforms.uOpacity.value = opacity;
      points.visible = burst > 0.005 && opacity > 0.005;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/** Build subtle hairline reference floor ring under the Safety Car */
function buildCarPedestal(): {
  group: THREE.Group;
  setOpacity: (op: number) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const positions: number[] = [];
  const colors: number[] = [];
  const coral = new THREE.Color(CORAL_HEX);
  const dark = new THREE.Color(0x333333);

  const push = (x0: number, z0: number, x1: number, z1: number, c: THREE.Color, a: number): void => {
    positions.push(x0, 0.01, z0, x1, 0.01, z1);
    colors.push(c.r * a, c.g * a, c.b * a, c.r * a, c.g * a, c.b * a);
  };

  // Concentric technical rings
  for (const [rad, col, alpha] of [
    [6.6, coral, 0.55],
    [8.4, dark, 0.75],
    [10.2, dark, 0.42],
  ] as const) {
    const segs = 64;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      push(Math.cos(a0) * rad, Math.sin(a0) * rad, Math.cos(a1) * rad, Math.sin(a1) * rad, col, alpha);
    }
  }

  // Orthogonal crosshair ticks
  push(-11.5, 0, -6.2, 0, coral, 0.42);
  push(6.2, 0, 11.5, 0, coral, 0.42);
  push(0, -11.5, 0, -6.2, dark, 0.6);
  push(0, 6.2, 0, 11.5, dark, 0.6);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geo, mat);
  group.add(lines);

  return {
    group,
    setOpacity: (op: number) => {
      mat.opacity = op;
      group.visible = op > 0.005;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

/**
 * Build animated 3D F1 wind-tunnel aerodynamics streamlines arcing over the
 * RB19 front wing, halo, sidepods, and rear wing diffuser wake.
 */
function buildAeroStreamlines(): {
  group: THREE.Group;
  setState: (opacity: number, time: number) => void;
  dispose: () => void;
} {
  const group = new THREE.Group();
  group.name = 'f1-aero-streamlines';

  const linePositions: number[] = [];
  const lineColors: number[] = [];
  const particlePositions: number[] = [];
  const particleSeeds: number[] = [];
  const particleLanes: number[] = [];

  const coral = new THREE.Color(CORAL_HEX);
  const bright = new THREE.Color(0xff947d);
  const dim = new THREE.Color(CORAL_DIM_HEX);

  // 18 longitudinal streamline lanes spanning across the 12.2-unit F1 car chassis
  const zLanes = [
    -2.9, -2.35, -1.8, -1.25, -0.75, -0.28,
     0.28,  0.75,  1.25,  1.8,  2.35,  2.9,
  ];
  const xMin = -12.5;
  const xMax = 12.5;
  const steps = 64;

  const sampleAeroY = (x: number, z: number, tierOffset: number): number => {
    const absZ = Math.abs(z);
    // Lateral envelope: narrower over center airbox/halo, wider over wings & sidepods
    const centerFactor = Math.exp(-(absZ * absZ) / 1.5);
    const wingFactor = Math.exp(-(Math.pow(absZ - 1.7, 2)) / 0.9);
    // Nose/front wing lift (around x = +5.2)
    const frontLift = 0.85 * Math.exp(-Math.pow(x - 4.4, 2) / 3.8) * (0.45 + 0.55 * centerFactor);
    // Main halo / airbox / engine cover peak (around x = 0..1.2)
    const canopyLift = 2.65 * Math.exp(-Math.pow(x - 0.15, 2) / 8.5) * centerFactor;
    // Sidepod sweep (around x = -0.8)
    const podLift = 1.45 * Math.exp(-Math.pow(x + 0.4, 2) / 7.0) * wingFactor;
    // Rear wing kick-up & wake turbulence (around x = -5.2)
    const rearLift = 1.55 * Math.exp(-Math.pow(x + 4.9, 2) / 3.0) * (0.55 + 0.45 * wingFactor);
    // Gentle downstream diffuser wash
    const wakeWave = x < -4.8 ? Math.sin((x + 4.8) * 1.35 + absZ * 1.7) * 0.28 : 0;
    return 0.42 + tierOffset + frontLift + canopyLift + podLift + rearLift + wakeWave;
  };

  const sampleAeroZ = (x: number, z: number): number => {
    // Subtle outwash deflection around front wheels & sidepods
    const outwash = Math.sign(z || 1) * 0.42 * Math.exp(-Math.pow(x - 1.8, 2) / 9.5) * Math.min(1, Math.abs(z) / 1.5);
    return z + outwash;
  };

  const tiers = [0.0, 0.95, 2.05];
  tiers.forEach((tier, tIdx) => {
    const colBase = tIdx === 0 ? bright : tIdx === 1 ? coral : dim;
    zLanes.forEach((z, zIdx) => {
      // Keep top tier focused over center cockpit & wings
      if (tIdx === 2 && Math.abs(z) > 1.9) return;
      for (let i = 0; i < steps; i++) {
        const u0 = i / steps;
        const u1 = (i + 1) / steps;
        const x0 = xMax - u0 * (xMax - xMin);
        const x1 = xMax - u1 * (xMax - xMin);
        const y0 = sampleAeroY(x0, z, tier);
        const y1 = sampleAeroY(x1, z, tier);
        const zz0 = sampleAeroZ(x0, z);
        const zz1 = sampleAeroZ(x1, z);
        const fade = Math.sin(u0 * Math.PI);
        const intensity = (tIdx === 0 ? 0.58 : tIdx === 1 ? 0.36 : 0.22) * (0.15 + 0.85 * fade);
        linePositions.push(x0, y0, zz0, x1, y1, zz1);
        lineColors.push(
          colBase.r * intensity, colBase.g * intensity, colBase.b * intensity,
          colBase.r * intensity, colBase.g * intensity, colBase.b * intensity,
        );
      }

      // 6 fast-moving airflow streak particles per ribbon
      const perLane = tIdx === 0 ? 6 : 4;
      for (let k = 0; k < perLane; k++) {
        particlePositions.push(xMax, sampleAeroY(0, z, tier), z);
        particleSeeds.push((k / perLane) + (zIdx * 0.07 + tIdx * 0.19) % 1);
        particleLanes.push(z, tier, 1.0);
      }
    });
  });

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  group.add(lines);

  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.Float32BufferAttribute(particlePositions, 3));
  pGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(particleSeeds, 1));
  pGeo.setAttribute('aLane', new THREE.Float32BufferAttribute(particleLanes, 3));

  const uniforms = {
    uOpacity: { value: 0 },
    uTime: { value: 0 },
  };
  const pMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute vec3 aLane;
      uniform float uTime;
      varying float vFade;
      void main() {
        float u = fract(aSeed + uTime * (0.42 + aLane.y * 0.04));
        float x = 12.5 - u * 25.0;
        float z = aLane.x;
        float absZ = abs(z);
        float centerF = exp(-(absZ * absZ) / 1.5);
        float wingF = exp(-pow(absZ - 1.7, 2.0) / 0.9);
        float frontLift = 0.85 * exp(-pow(x - 4.4, 2.0) / 3.8) * (0.45 + 0.55 * centerF);
        float canopyLift = 2.65 * exp(-pow(x - 0.15, 2.0) / 8.5) * centerF;
        float podLift = 1.45 * exp(-pow(x + 0.4, 2.0) / 7.0) * wingF;
        float rearLift = 1.55 * exp(-pow(x + 4.9, 2.0) / 3.0) * (0.55 + 0.45 * wingF);
        float wakeWave = x < -4.8 ? sin((x + 4.8) * 1.35 + absZ * 1.7 - uTime * 7.0) * 0.28 : 0.0;
        float y = 0.42 + aLane.y + frontLift + canopyLift + podLift + rearLift + wakeWave;
        float outwash = sign(z == 0.0 ? 1.0 : z) * 0.42 * exp(-pow(x - 1.8, 2.0) / 9.5) * min(1.0, absZ / 1.5);
        vec4 mv = modelViewMatrix * vec4(x, y, z + outwash, 1.0);
        gl_Position = projectionMatrix * mv;
        vFade = sin(u * 3.14159265);
        gl_PointSize = clamp(3.2 * (28.0 / max(4.0, -mv.z)), 1.5, 6.5);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying float vFade;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        if (max(abs(c.x), abs(c.y)) > 0.46) discard;
        float a = uOpacity * vFade * 0.95;
        if (a < 0.01) discard;
        gl_FragColor = vec4(1.0, 0.56, 0.44, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flowDots = new THREE.Points(pGeo, pMat);
  flowDots.frustumCulled = false;
  group.add(flowDots);

  return {
    group,
    setState: (opacity: number, time: number) => {
      lineMat.opacity = opacity;
      uniforms.uOpacity.value = opacity;
      uniforms.uTime.value = time;
      group.visible = opacity > 0.005;
    },
    dispose: () => {
      lineGeo.dispose();
      lineMat.dispose();
      pGeo.dispose();
      pMat.dispose();
    },
  };
}

export function MasterCanvas({ scrollProgressRef, onWebGLFail }: MasterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onWebGLFailRef = useRef(onWebGLFail);
  onWebGLFailRef.current = onWebGLFail;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const profile = detectDeviceProfile();
    window.__BHAG_CAR_STATUS__ = 'idle';

    if (!profile.hasWebGL) {
      window.__BHAG_CAR_STATUS__ = 'fallback';
      onWebGLFailRef.current?.();
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !profile.isLowEnd,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      window.__BHAG_CAR_STATUS__ = 'fallback';
      onWebGLFailRef.current?.();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, profile.pixelRatioCap, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(BG_HEX, 1);
    renderer.toneMapping = THREE.NoToneMapping;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(BG_HEX);

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 600);
    camera.position.set(106, 46, 92);

    // 1. Procedural JLN Stadium
    const stadium = buildJLNStadium({
      detailScale: profile.stadiumDetailScale,
      pixelRatio: dpr,
    });
    scene.add(stadium.group);

    // 2. Safety Car wrapper (positioned separately so camera choreography stays clean)
    const carRoot = new THREE.Group();
    carRoot.name = 'safety-car-root';
    carRoot.visible = false;
    scene.add(carRoot);

    const carPedestal = buildCarPedestal();
    carRoot.add(carPedestal.group);

    // 2b. Animated F1 aerodynamics wind-tunnel streamlines around RB19 chassis
    const aeroFlow = buildAeroStreamlines();
    carRoot.add(aeroFlow.group);

    const carSolidMaterials: THREE.MeshBasicMaterial[] = [];
    const carEdgeMaterials: THREE.LineBasicMaterial[] = [];
    let carDisposed = false;
    let carLoadStarted = false;
    let carReady = false;

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    const loadSafetyCar = (): void => {
      if (carLoadStarted) return;
      carLoadStarted = true;

      // Phones (<640px) use crisp safety-car-fallback.jpg to save ~39 MB mobile data; tablets/desktops load live GLB
      if (window.innerWidth < 640 || profile.isLowEnd) {
        window.__BHAG_CAR_STATUS__ = 'fallback';
        return;
      }

      window.__BHAG_CAR_STATUS__ = 'loading';
      gltfLoader.load(
        CAR_GLB_URL,
        (gltf) => {
          if (carDisposed) {
            gltf.scene.traverse((obj) => {
              if (obj instanceof THREE.Mesh) {
                obj.geometry.dispose();
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach((m) => {
                  disposeMaterialTextures(m);
                  m.dispose();
                });
              }
            });
            return;
          }

          const model = gltf.scene;
          const solidMat = new THREE.MeshBasicMaterial({
            color: CAR_MATTE_HEX,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
            transparent: true,
            opacity: 0,
          });
          const edgeMat = new THREE.LineBasicMaterial({
            color: 0xf0654a,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          });
          carSolidMaterials.push(solidMat);
          carEdgeMaterials.push(edgeMat);

          // Override EVERY mesh material: pure matte #100504 + crisp #F0654A coral edge overlay
          // (zero team livery, zero chrome, zero reflections)
          const pendingEdges: Array<{ mesh: THREE.Mesh; edges: THREE.LineSegments }> = [];
          model.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              const oldMats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of oldMats) {
                disposeMaterialTextures(m);
                m.dispose();
              }
              obj.material = solidMat;
              obj.castShadow = false;
              obj.receiveShadow = false;

              const edgesGeo = new THREE.EdgesGeometry(obj.geometry, 12);
              const edgeLines = new THREE.LineSegments(edgesGeo, edgeMat);
              edgeLines.name = `${obj.name || 'car'}-edges`;
              pendingEdges.push({ mesh: obj, edges: edgeLines });
            }
          });
          for (const item of pendingEdges) {
            item.mesh.add(item.edges);
          }

          // Normalize scale & center cleanly on ground plane (y = 0)
          model.updateMatrixWorld(true);
          const rawBox = new THREE.Box3().setFromObject(model);
          const rawSize = new THREE.Vector3();
          const rawCenter = new THREE.Vector3();
          rawBox.getSize(rawSize);
          rawBox.getCenter(rawCenter);
          const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
          const targetLen = 12.2;
          const scaleFactor = targetLen / maxDim;

          model.scale.setScalar(scaleFactor);
          // Align long axis along X for dramatic profile sweeps
          if (rawSize.z > rawSize.x) {
            model.rotation.y = Math.PI * 0.5;
          }
          model.updateMatrixWorld(true);

          const scaledBox = new THREE.Box3().setFromObject(model);
          const scaledCenter = new THREE.Vector3();
          scaledBox.getCenter(scaledCenter);
          model.position.x -= scaledCenter.x;
          model.position.z -= scaledCenter.z;
          model.position.y -= scaledBox.min.y;

          carRoot.add(model);
          carReady = true;
          window.__BHAG_CAR_STATUS__ = 'ready';
        },
        undefined,
        () => {
          if (!carDisposed) {
            window.__BHAG_CAR_STATUS__ = 'fallback';
          }
        },
      );
    };

    // 3. Grid perspective tunnel (0.52–0.70)
    const gridTunnel = buildGridTunnel(profile.stadiumDetailScale);
    scene.add(gridTunnel.group);

    // 4. Ambient low-opacity floating coral pixel dust (0.70–0.88)
    const ambientDust = buildAmbientDust(profile.stadiumDetailScale, dpr);
    scene.add(ambientDust.points);

    // 5. Lights Out deterministic coral pixel burst (0.88–1.00)
    const lightsOutBurst = buildLightsOutBurst(profile.stadiumDetailScale, dpr);
    scene.add(lightsOutBurst.points);

    // Pointer / raycaster state (window listeners so canvas stays pointer-events: none)
    const pointerNDC = new THREE.Vector2(9, 9);
    const prevPointerNDC = new THREE.Vector2(9, 9);
    let pointerActive = false;
    let pointerSpeed = 0;
    const raycaster = new THREE.Raycaster();

    const handlePointerMove = (e: PointerEvent): void => {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      const move = pointerNDC.distanceTo(prevPointerNDC);
      if (pointerActive && move < 1.2) {
        pointerSpeed = Math.min(1.6, pointerSpeed + move * 7.5);
      }
      prevPointerNDC.copy(pointerNDC);
      pointerActive = true;
    };

    const handlePointerLeave = (): void => {
      pointerActive = false;
    };

    const handleResize = (): void => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, profile.pixelRatioCap, 1.5);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      stadium.uniforms.uPixelRatio.value = nextDpr;
    };

    let failed = false;
    let rafId = 0;
    let isPaused = document.hidden;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothProgress = clamp01(scrollProgressRef.current);

    // Pre-allocated camera vectors (zero per-frame GC allocations)
    const camPos = new THREE.Vector3();
    const camTarget = new THREE.Vector3();
    const tmpPos = new THREE.Vector3();
    const tmpTarget = new THREE.Vector3();
    const tmpExit = new THREE.Vector3();

    const handleContextLost = (event: Event): void => {
      event.preventDefault();
      failed = true;
      cancelAnimationFrame(rafId);
      window.__BHAG_CAR_STATUS__ = 'fallback';
      onWebGLFailRef.current?.();
    };

    const renderFrame = (now: number): void => {
      if (failed || isPaused) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      // Smooth frame-rate-independent lerp for exact reversible scroll
      const rawProgress = clamp01(scrollProgressRef.current);
      const damp = 1 - Math.exp(-7.5 * dt);
      smoothProgress += (rawProgress - smoothProgress) * damp;
      const p = smoothProgress;

      // Start loading 3D F1 Safety Car right away so it's ready before Ch 03
      if (!carLoadStarted) {
        loadSafetyCar();
      }

      // Measure actual DOM position of Safety Car showcase so F1 car ALWAYS aligns cleanly
      const carStageEl = document.getElementById('safety-car-stage');
      let carInView = 0;
      let carOrbitLocal = 0.5;
      if (carStageEl) {
        const rect = carStageEl.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        // 0 when far away, 1 when centered in viewport
        const enter = 1 - Math.max(0, (rect.top - vh * 0.85) / (vh * 0.45));
        const exit = 1 - Math.max(0, (vh * 0.15 - rect.bottom) / (vh * 0.45));
        carInView = clamp01(Math.min(enter, exit));
        carOrbitLocal = clamp01((vh - rect.top) / (vh + rect.height));
      }

      // Measure actual DOM position of #arena so the top-down -> start-line flight happens ON #arena
      // across EVERY viewport size (390px mobile AND 1280px+ desktop)!
      const arenaEl = document.getElementById('arena');
      let arenaDive = 0;
      let useArenaDive = false;
      if (arenaEl) {
        const aRect = arenaEl.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        // 0 when #arena top enters bottom of viewport; 1 when #arena bottom reaches mid-viewport
        const span = Math.max(vh * 0.65, aRect.height + vh * 0.25);
        arenaDive = clamp01((vh - aRect.top) / span);
        useArenaDive = aRect.top < vh && aRect.bottom > -vh * 0.35;
      }

      // Compute layer visibility envelopes
      const stadiumHeroOpacity = 1.0 - smoothstep(0.08, 0.22, p) * 0.28;
      const stadiumArenaBoost = useArenaDive ? 0.45 : smoothstep(0.20, 0.28, p) * 0.55;
      const stadiumCarClear = 1.0 - smoothstep(0.08, 0.65, carInView);
      const stadiumGridClear = 1.0 - smoothstep(0.32, 0.46, p);
      const stadiumFinaleReturn = smoothstep(0.86, 0.95, p) * 0.68;
      const stadiumOpacity = clamp01(
        (stadiumHeroOpacity + stadiumArenaBoost) * Math.min(stadiumCarClear, stadiumGridClear) + stadiumFinaleReturn,
      );

      const stadiumDissolve =
        smoothstep(0.05, 0.85, carInView) * 0.45;

      const carOpacity = carReady ? Math.max(carInView, smoothstep(0.28, 0.34, p) * (1.0 - smoothstep(0.49, 0.55, p)) * (carStageEl ? 0 : 1)) : 0;

      const tunnelOpacity = (1.0 - carInView) * smoothstep(0.44, 0.52, p) * (1.0 - smoothstep(0.67, 0.72, p)) * 0.72;
      const dustOpacity = (1.0 - carInView) * smoothstep(0.68, 0.74, p) * (1.0 - smoothstep(0.86, 0.92, p)) * 0.32;
      const burstProgress = smoothstep(0.92, 0.995, p);
      const burstOpacity = smoothstep(0.89, 0.94, p);

      // Interactive pointer flow intensity (strongest in Hero & Arena dive)
      pointerSpeed *= Math.exp(-4.5 * dt);
      const flowZone =
        (1.0 - smoothstep(0.14, 0.21, p)) * 0.75 +
        (useArenaDive ? 1.35 : 0);
      const targetFlow = pointerActive ? flowZone : flowZone * 0.12;
      stadium.uniforms.uFlow.value += (targetFlow - stadium.uniforms.uFlow.value) * Math.min(1, dt * 6);
      stadium.uniforms.uFlowSpeed.value = pointerSpeed;

      // Scroll-driven camera choreography (DOM-locked for Arena dive & Safety Car!)
      const orbitDrift = elapsed * 0.032;
      if (carInView > 0.15 && carReady) {
        // DRAMATIC LOW-ANGLE F1 SAFETY CAR ORBIT (locks cleanly to #safety-car-stage)
        const carAng = lerp(-0.95, 2.25, carOrbitLocal) + elapsed * 0.18;
        const carR = lerp(13.2, 11.2, Math.sin(carOrbitLocal * Math.PI));
        const carY = lerp(2.15, 3.85, Math.sin(carOrbitLocal * Math.PI * 0.85));
        camPos.set(Math.cos(carAng) * carR, carY, Math.sin(carAng) * carR);
        camTarget.set(0, 1.0, 0);
      } else if (useArenaDive) {
        // STADIUM DIVE (DOM-LOCKED to #arena): fly smoothly from high top-down view straight down to the 9-lane start line!
        const t = smoothstep(0.0, 0.92, arenaDive);
        const topAng = 0.72 + orbitDrift * 0.5;
        const topX = Math.cos(topAng) * 44;
        const topZ = Math.sin(topAng) * 44 * 0.92;
        const easeY = Math.pow(t, 0.78);
        camPos.set(
          lerp(topX, 35.5, t),
          lerp(116, 4.6, easeY),
          lerp(topZ, 13.3, t),
        );
        camTarget.set(
          lerp(0, 8.5, t),
          lerp(0, 1.1, t),
          lerp(0, 13.3, t),
        );
      } else if (p < 0.22) {
        // HERO / MANIFESTO: high top-down aerial view of the illuminated JLN Stadium oval
        const t = clamp01(p / 0.22);
        const ang = 0.56 + t * 0.18 + orbitDrift;
        const r = lerp(52, 44, t);
        const y = lerp(130, 116, t);
        camPos.set(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.92);
        camTarget.set(0, 0, 0);
      } else if (p < 0.52) {
        // FORMAT / SAFETY CAR: hold near start line & blend smoothly into F1 car orbit
        const t = smoothstep(0.32, 0.52, p);
        const blendIn = smoothstep(0.32, 0.37, p);
        const carAng = lerp(-0.82, 2.55, t) + elapsed * 0.14;
        const carR = lerp(13.6, 11.4, Math.sin(t * Math.PI));
        const carY = lerp(2.2, 3.6, Math.sin(t * Math.PI * 0.85));
        tmpPos.set(Math.cos(carAng) * carR, carY, Math.sin(carAng) * carR);
        tmpTarget.set(0, 1.05, 0);

        tmpExit.set(35.5, 4.6, 13.3);
        camPos.lerpVectors(tmpExit, tmpPos, blendIn);
        tmpExit.set(8.5, 1.1, 13.3);
        camTarget.lerpVectors(tmpExit, tmpTarget, blendIn);
      } else if (p < 0.70) {
        // 0.52–0.70 GRID: centered perspective corridor behind DOM P100->P1 grid
        const t = smoothstep(0.52, 0.70, p);
        const blendIn = smoothstep(0.52, 0.56, p);
        tmpPos.set(0, 0.8 + Math.sin(elapsed * 0.3) * 0.15, 18 - t * 6);
        tmpTarget.set(0, -1.2, -90);

        tmpExit.set(Math.cos(2.38) * 15.2, 2.05, Math.sin(2.38) * 15.2);
        camPos.lerpVectors(tmpExit, tmpPos, blendIn);
        tmpExit.set(0, 1.15, 0);
        camTarget.lerpVectors(tmpExit, tmpTarget, blendIn);
      } else if (p < 0.88) {
        // 0.70–0.88 ARCHIVE / OFFTRACK / KIT / PARTNERS: calm flat plane
        camPos.set(0, 0, 20);
        camTarget.set(0, 0, -60);
      } else {
        // 0.88–1.00 LIGHTS OUT: pull back to dark aerial stadium + coral pixel burst
        const t = smoothstep(0.88, 1.0, p);
        const ang = 2.65 + t * 0.52 + orbitDrift * 0.75;
        const r = lerp(128, 114, t);
        const y = lerp(56, 44, t);
        camPos.set(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.9);
        camTarget.set(0, 8, 0);
      }

      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      // Update stadium uniforms & raycaster
      stadium.group.visible = stadiumOpacity > 0.005;
      if (stadium.group.visible) {
        stadium.uniforms.uTime.value = elapsed;
        stadium.uniforms.uOpacity.value = stadiumOpacity;
        stadium.uniforms.uDissolve.value = stadiumDissolve;
        if (pointerActive) {
          raycaster.setFromCamera(pointerNDC, camera);
          stadium.uniforms.uRayOrigin.value.copy(raycaster.ray.origin);
          stadium.uniforms.uRayDir.value.copy(raycaster.ray.direction);
        }
      }

      // Update Safety Car + Aerodynamics streamlines visibility & material opacity
      carRoot.visible = carOpacity > 0.005;
      if (carRoot.visible) {
        carPedestal.setOpacity(carOpacity);
        aeroFlow.setState(carOpacity, elapsed);
        for (const m of carSolidMaterials) {
          m.opacity = Math.min(0.98, carOpacity);
        }
        for (const m of carEdgeMaterials) {
          m.opacity = Math.min(0.92, carOpacity * 0.95);
        }
      }

      // Update Grid tunnel, Ambient dust, and Lights Out burst
      gridTunnel.setOpacity(tunnelOpacity);
      if (tunnelOpacity > 0.005) {
        gridTunnel.setProgress(p, elapsed);
      }
      ambientDust.setState(dustOpacity, elapsed);
      lightsOutBurst.setBurst(burstProgress, burstOpacity);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    const handleVisibilityChange = (): void => {
      if (document.hidden) {
        isPaused = true;
        cancelAnimationFrame(rafId);
      } else {
        isPaused = false;
        lastTime = performance.now();
        if (!failed) {
          rafId = requestAnimationFrame(renderFrame);
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    canvas.addEventListener('webglcontextlost', handleContextLost, false);

    if (!isPaused) {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      carDisposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);

      stadium.dispose();
      gridTunnel.dispose();
      ambientDust.dispose();
      lightsOutBurst.dispose();
      carPedestal.dispose();
      aeroFlow.dispose();

      // Dispose any loaded Safety Car geometries & materials
      carRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            disposeMaterialTextures(m);
            m.dispose();
          });
        }
      });

      dracoLoader.dispose();
      renderer.dispose();
    };
  }, [scrollProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
        display: 'block',
        backgroundColor: '#050505',
      }}
    />
  );
}
