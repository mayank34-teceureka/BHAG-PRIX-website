import * as THREE from 'three';

export interface StadiumBuildOptions {
  /** Detail scale in [0.45, 1.0] — reduces interior dot density cleanly on mobile/low-end without breaking silhouettes */
  detailScale?: number;
  /** Initial WebGL pixel ratio cap for crisp point sizing */
  pixelRatio?: number;
}

export interface StadiumUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
  uDissolve: THREE.IUniform<number>;
  uPixelRatio: THREE.IUniform<number>;
  uRayOrigin: THREE.IUniform<THREE.Vector3>;
  uRayDir: THREE.IUniform<THREE.Vector3>;
  uFlow: THREE.IUniform<number>;
  uFlowSpeed: THREE.IUniform<number>;
  uFlowRadius: THREE.IUniform<number>;
  uTrackPulseSpeed: THREE.IUniform<number>;
  uSizeScale: THREE.IUniform<number>;
}

export interface JLNStadiumObject {
  group: THREE.Group;
  uniforms: StadiumUniforms;
  pointCount: number;
  lineVertexCount: number;
  dispose: () => void;
}

const SEED = 20270221;
const TWO_PI = Math.PI * 2;
const PETAL_COUNT = 48;

// Exact BHAG PRIX coral-red palette on #050505 black
const PALETTE = {
  coral: new THREE.Color('#E4573D'),
  coralHot: new THREE.Color('#ff6a4d'),
  coralMid: new THREE.Color('#9e2113'),
  coralDark: new THREE.Color('#4d0d07'),
  peach: new THREE.Color('#ffd9c4'),
  warmWhite: new THREE.Color('#fff4ec'),
};

// Dot types consumed by fragment shader
const DOT_ROUND = 0;
const DOT_CROSS = 1;
const DOT_SQUARE = 2;
const DOT_TWINKLE = 3;

// Vertex behaviour kinds consumed by vertex shader
const KIND_STATIC = 0;
const KIND_TRACK_PULSE = 1;
const KIND_DISSOLVE = 2;
const KIND_DUST = 3;

/** Deterministic Mulberry32 PRNG */
function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class PointBufferBuilder {
  positions: number[] = [];
  colors: number[] = [];
  sizes: number[] = [];
  types: number[] = [];
  phases: number[] = [];
  drifts: number[] = [];
  kinds: number[] = [];

  add(
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    size: number,
    type: number,
    phase = 0,
    kind = KIND_STATIC,
    dx = 0,
    dy = 0,
    dz = 0,
    shade = 1.0,
  ): void {
    this.positions.push(x, y, z);
    this.colors.push(color.r * shade, color.g * shade, color.b * shade);
    this.sizes.push(size);
    this.types.push(type);
    this.phases.push(phase);
    this.drifts.push(dx, dy, dz);
    this.kinds.push(kind);
  }

  toGeometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(this.sizes, 1));
    geo.setAttribute('aType', new THREE.Float32BufferAttribute(this.types, 1));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.phases, 1));
    geo.setAttribute('aDrift', new THREE.Float32BufferAttribute(this.drifts, 3));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kinds, 1));
    geo.computeBoundingSphere();
    return geo;
  }
}

class LineBufferBuilder {
  positions: number[] = [];
  colors: number[] = [];
  phases: number[] = [];
  kinds: number[] = [];

  addSegment(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    color: THREE.Color,
    alpha = 1.0,
    phase0 = 0,
    phase1 = 0,
    kind = KIND_STATIC,
  ): void {
    this.positions.push(x0, y0, z0, x1, y1, z1);
    this.colors.push(
      color.r * alpha,
      color.g * alpha,
      color.b * alpha,
      color.r * alpha,
      color.g * alpha,
      color.b * alpha,
    );
    this.phases.push(phase0, phase1);
    this.kinds.push(kind, kind);
  }

  toGeometry(): THREE.BufferGeometry {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(this.phases, 1));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kinds, 1));
    geo.computeBoundingSphere();
    return geo;
  }
}

/** Exact capsule point for the 9-lane running track: straightaway half-length a=19, arc radius r */
function capsulePoint(a: number, r: number, t: number): { x: number; z: number; nx: number; nz: number } {
  const straight = 2 * a;
  const arc = Math.PI * r;
  const perim = 2 * straight + 2 * arc;
  let d = (((t % 1) + 1) % 1) * perim;

  // Home straight (+z), running from west (-a) toward east (+a)
  if (d < straight) {
    return { x: -a + d, z: r, nx: 0, nz: 1 };
  }
  d -= straight;

  // East semicircle (+x), sweeping from +z through +x to -z
  if (d < arc) {
    const ang = Math.PI * 0.5 - d / r;
    const nx = Math.cos(ang);
    const nz = Math.sin(ang);
    return { x: a + nx * r, z: nz * r, nx, nz };
  }
  d -= arc;

  // Back straight (-z), running from east (+a) toward west (-a)
  if (d < straight) {
    return { x: a - d, z: -r, nx: 0, nz: -1 };
  }
  d -= straight;

  // West semicircle (-x), sweeping from -z through -x to +z
  const ang = -Math.PI * 0.5 - d / r;
  const nx = Math.cos(ang);
  const nz = Math.sin(ang);
  return { x: -a + nx * r, z: nz * r, nx, nz };
}

/** Roof petal surface elevation and coordinates (rx 64 -> 38.8, rz 46 -> 26.8) */
function roofPoint(theta: number, u: number): { x: number; y: number; z: number; isSeam: boolean; petalU: number } {
  const sector = TWO_PI / PETAL_COUNT;
  const local = (((theta % sector) + sector) % sector) / sector; // 0..1 across petal
  const sym = Math.abs(local - 0.5) * 2; // 0 at centre ridge, 1 at seam
  const pointedTip = (1 - sym) * (1 - sym) * 2.4 * Math.pow(u, 1.8);

  const rx = 38.8 + (64.0 - 38.8) * u + pointedTip;
  const rz = 26.8 + (46.0 - 26.8) * u + pointedTip * 0.72;

  // Slight arch higher on east/west sides like JLN Stadium
  const crown = 2.6 * Math.sin(theta) * Math.sin(theta) + 1.2;
  const baseSlope = 19.6 + 6.4 * Math.sin(u * Math.PI * 0.72) + crown * (0.45 + 0.55 * u);
  // Belly curves upward slightly, ridge peeks sharply, seam droops cleanly
  const belly = Math.cos(sym * Math.PI * 0.5) * 2.05 * Math.sin(u * Math.PI);
  const ridge = Math.pow(1 - sym, 3.0) * 1.15 * (0.25 + 0.75 * u);
  const seamDroop = -Math.pow(sym, 2.2) * 2.3 * (0.35 + 0.65 * u);

  return {
    x: Math.cos(theta) * rx,
    y: baseSlope + belly + ridge + seamDroop,
    z: Math.sin(theta) * rz,
    isSeam: sym > 0.92,
    petalU: sym,
  };
}

function buildStadiumPointsVertexShader(): string {
  return /* glsl */ `
    attribute vec3 aColor;
    attribute float aSize;
    attribute float aType;
    attribute float aPhase;
    attribute vec3 aDrift;
    attribute float aKind;

    uniform float uTime;
    uniform float uOpacity;
    uniform float uDissolve;
    uniform float uPixelRatio;
    uniform vec3 uRayOrigin;
    uniform vec3 uRayDir;
    uniform float uFlow;
    uniform float uFlowSpeed;
    uniform float uFlowRadius;
    uniform float uTrackPulseSpeed;
    uniform float uSizeScale;

    varying vec3 vColor;
    varying float vAlpha;
    varying float vType;
    varying float vTwinkle;

    void main() {
      vec3 pos = position;
      vec3 col = aColor;
      float alpha = uOpacity;
      float twinkle = 1.0;
      float sizeMul = 1.0;

      // Gentle architectural breathing on roof & upper structure
      if (aKind < 0.5) {
        float breath = sin(uTime * 0.55 + pos.x * 0.045 + pos.z * 0.055) * 0.14;
        pos.y += breath * smoothstep(14.0, 26.0, pos.y);
      }

      // Continuous lapping light pulse along the 9-lane track
      if (aKind > 0.5 && aKind < 1.5) {
        float head = fract(uTime * uTrackPulseSpeed);
        float distBehind = fract(head - aPhase);
        // Primary bright crest + trailing fade
        float tail = smoothstep(0.18, 0.0, distBehind);
        float crest = smoothstep(0.025, 0.0, distBehind);
        // Secondary faint counter-lap marker
        float head2 = fract(head + 0.5);
        float tail2 = smoothstep(0.09, 0.0, fract(head2 - aPhase)) * 0.45;
        float pulse = max(tail, tail2);

        col = mix(col, vec3(1.0, 0.48, 0.34), pulse * 0.78);
        col = mix(col, vec3(1.0, 0.956, 0.925), crest * 0.95);
        sizeMul = 1.0 + pulse * 0.85 + crest * 1.1;
        alpha *= 0.82 + pulse * 0.65;
      }

      // Dissolving square pixels biased east (+X)
      if (aKind > 1.5 && aKind < 2.5) {
        float cycle = fract(uTime * 0.08 + aPhase);
        float driftAmt = cycle * (1.0 + uDissolve * 1.9);
        pos += aDrift * driftAmt * 14.0;
        pos.y += sin(uTime * 0.7 + aPhase * 12.566) * 0.85;
        float fadeEdge = smoothstep(0.0, 0.18, cycle) * smoothstep(1.0, 0.68, cycle);
        alpha *= fadeEdge * (0.65 + uDissolve * 0.35);
        sizeMul = mix(1.25, 0.42, cycle);
      }

      // Sparse ambient pixel dust
      if (aKind > 2.5) {
        float t = uTime * 0.16 + aPhase * 6.28318;
        pos.x += sin(t * 0.9 + aPhase * 3.1) * 1.8;
        pos.y += cos(t * 0.7) * 1.4;
        pos.z += sin(t * 0.6 + aPhase * 5.7) * 1.8;
        alpha *= 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.2 + aPhase * 19.0));
      }

      // Scroll-driven outer dissolve scatter (keeps silhouette readable)
      if (uDissolve > 0.001 && aKind < 1.5) {
        float radial = smoothstep(32.0, 78.0, length(pos.xz));
        float scatter = uDissolve * radial * (0.4 + fract(aPhase * 7.31));
        pos.x += scatter * 9.5;
        pos.y += sin(aPhase * 28.0 + uTime * 0.9) * scatter * 3.8;
        alpha *= 1.0 - scatter * 0.55;
      }

      // Exact cursor/finger ray displacement flow field
      if (uFlow > 0.001) {
        float rayT = max(0.0, dot(pos - uRayOrigin, uRayDir));
        vec3 closest = uRayOrigin + uRayDir * rayT;
        vec3 delta = pos - closest;
        float dist = length(delta);
        if (dist < uFlowRadius && dist > 0.0001) {
          float falloff = 1.0 - dist / uFlowRadius;
          float w = falloff * falloff;
          vec3 pushDir = delta / dist;
          vec3 swirlDir = normalize(cross(uRayDir, pushDir) + vec3(0.0001));
          float strength = w * uFlow * (2.6 + uFlowSpeed * 4.4);
          pos += pushDir * strength + swirlDir * (strength * 0.42 * sin(uTime * 2.2 + aPhase * 10.0));
          col = mix(col, vec3(1.0, 0.85, 0.76), w * 0.45 * min(1.0, uFlow));
          sizeMul += w * 0.45;
        }
      }

      // Twinkling lights (lamp heads, crowd phone lights, LED sparkles)
      if (aType > 2.5) {
        float w1 = sin(uTime * 3.1 + aPhase * 43.17);
        float w2 = sin(uTime * 7.3 + aPhase * 19.73);
        twinkle = 0.42 + 0.58 * pow(max(0.0, 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4)), 2.2);
        sizeMul *= 0.8 + twinkle * 0.55;
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;

      float invDepth = 1.0 / max(1.0, -mvPosition.z);
      float pt = aSize * sizeMul * uSizeScale * uPixelRatio * (155.0 * invDepth);
      gl_PointSize = clamp(pt, 1.0, 14.0);

      vColor = col;
      vAlpha = clamp(alpha, 0.0, 1.0);
      vType = aType;
      vTwinkle = twinkle;
    }
  `;
}

function buildStadiumPointsFragmentShader(): string {
  return /* glsl */ `
    varying vec3 vColor;
    varying float vAlpha;
    varying float vType;
    varying float vTwinkle;

    void main() {
      vec2 uv = gl_PointCoord;
      vec2 c = uv - 0.5;
      float alpha = vAlpha;
      vec3 col = vColor;

      if (vType < 0.5) {
        // 0: crisp round dot
        float d = length(c);
        if (d > 0.48) discard;
        alpha *= smoothstep(0.48, 0.24, d);
      } else if (vType < 1.5) {
        // 1: sharp crosshatch X
        float diag1 = abs(c.x - c.y);
        float diag2 = abs(c.x + c.y);
        float arm = min(diag1, diag2);
        if (arm > 0.14 || max(abs(c.x), abs(c.y)) > 0.48) discard;
        alpha *= 0.92;
      } else if (vType < 2.5) {
        // 2: razor-sharp 0px square pixel
        if (max(abs(c.x), abs(c.y)) > 0.46) discard;
      } else {
        // 3: tight twinkling diamond-core light (no blurry halo spam)
        float manhattan = abs(c.x) + abs(c.y);
        if (manhattan > 0.48) discard;
        float core = smoothstep(0.48, 0.10, manhattan);
        col = mix(col, vec3(1.0, 0.956, 0.925), core * 0.55 * vTwinkle);
        alpha *= core * vTwinkle;
      }

      if (alpha < 0.015) discard;
      gl_FragColor = vec4(col, alpha);
    }
  `;
}

function buildStadiumLinesVertexShader(): string {
  return /* glsl */ `
    attribute vec3 aColor;
    attribute float aPhase;
    attribute float aKind;

    uniform float uTime;
    uniform float uOpacity;
    uniform vec3 uRayOrigin;
    uniform vec3 uRayDir;
    uniform float uFlow;
    uniform float uFlowSpeed;
    uniform float uFlowRadius;
    uniform float uTrackPulseSpeed;

    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      vec3 pos = position;
      vec3 col = aColor;
      float alpha = uOpacity;

      if (aKind < 0.5) {
        float breath = sin(uTime * 0.55 + pos.x * 0.045 + pos.z * 0.055) * 0.12;
        pos.y += breath * smoothstep(14.0, 26.0, pos.y);
      }

      if (aKind > 0.5 && aKind < 1.5) {
        float head = fract(uTime * uTrackPulseSpeed);
        float distBehind = fract(head - aPhase);
        float tail = smoothstep(0.18, 0.0, distBehind);
        float crest = smoothstep(0.025, 0.0, distBehind);
        float pulse = max(tail, smoothstep(0.09, 0.0, fract(fract(head + 0.5) - aPhase)) * 0.4);
        col = mix(col, vec3(1.0, 0.5, 0.36), pulse * 0.72);
        col = mix(col, vec3(1.0, 0.956, 0.925), crest * 0.85);
        alpha *= 0.7 + pulse * 0.55;
      }

      if (uFlow > 0.001) {
        float rayT = max(0.0, dot(pos - uRayOrigin, uRayDir));
        vec3 closest = uRayOrigin + uRayDir * rayT;
        vec3 delta = pos - closest;
        float dist = length(delta);
        if (dist < uFlowRadius && dist > 0.0001) {
          float falloff = 1.0 - dist / uFlowRadius;
          float w = falloff * falloff;
          pos += (delta / dist) * (w * uFlow * (1.2 + uFlowSpeed * 2.2));
        }
      }

      vColor = col;
      vAlpha = clamp(alpha, 0.0, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;
}

function buildStadiumLinesFragmentShader(): string {
  return /* glsl */ `
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      if (vAlpha < 0.01) discard;
      gl_FragColor = vec4(vColor, vAlpha);
    }
  `;
}

export function buildJLNStadium(options: StadiumBuildOptions = {}): JLNStadiumObject {
  const detailScale = THREE.MathUtils.clamp(options.detailScale ?? 1.0, 0.45, 1.0);
  const pixelRatio = options.pixelRatio ?? 1.0;
  const rng = createRng(SEED);
  const pts = new PointBufferBuilder();
  const lines = new LineBufferBuilder();

  const stride = (base: number): number => Math.max(2, Math.round(base * detailScale));

  // ---------------------------------------------------------------------------
  // 1. 48 POINTED ROOF SAIL PETALS (rx 64->38.8, rz 46->26.8)
  //    Belly + centre ridge + drooping seam + underside ribs + zigzag ring truss + inner floodlight strip
  // ---------------------------------------------------------------------------
  const radialSteps = stride(13);
  const acrossSteps = stride(8);

  for (let p = 0; p < PETAL_COUNT; p++) {
    const theta0 = (p / PETAL_COUNT) * TWO_PI;
    const theta1 = ((p + 1) / PETAL_COUNT) * TWO_PI;
    const thetaMid = (theta0 + theta1) * 0.5;

    // Membrane dots across petal belly
    for (let r = 0; r <= radialSteps; r++) {
      const u = r / radialSteps;
      for (let a = 0; a < acrossSteps; a++) {
        const frac = a / acrossSteps;
        const theta = theta0 + frac * (theta1 - theta0);
        const rp = roofPoint(theta, u);
        const isEdge = a === 0 || r === radialSteps || r === 0;
        const isRidge = Math.abs(frac - 0.5) < 0.08;

        const col = isRidge
          ? PALETTE.coralHot
          : isEdge
            ? PALETTE.coral
            : u > 0.72
              ? PALETTE.coralMid
              : PALETTE.coral;
        const shade = isRidge ? 1.05 : isEdge ? 0.95 : 0.42 + 0.45 * (1 - rp.petalU);
        const type = isRidge && r % 2 === 0 ? DOT_CROSS : isEdge ? DOT_SQUARE : DOT_ROUND;
        const size = isRidge ? 1.35 : isEdge ? 1.25 : 0.85 + 0.35 * u;

        pts.add(rp.x, rp.y, rp.z, col, size, type, rng(), KIND_STATIC, 0, 0, 0, shade);
      }
    }

    // Centre ridge spine line & drooping seam lines
    const ridgeSegs = 6;
    for (let s = 0; s < ridgeSegs; s++) {
      const u0 = s / ridgeSegs;
      const u1 = (s + 1) / ridgeSegs;
      const a0 = roofPoint(thetaMid, u0);
      const a1 = roofPoint(thetaMid, u1);
      lines.addSegment(a0.x, a0.y, a0.z, a1.x, a1.y, a1.z, PALETTE.coral, 0.78);

      const sm0 = roofPoint(theta0, u0);
      const sm1 = roofPoint(theta0, u1);
      lines.addSegment(sm0.x, sm0.y, sm0.z, sm1.x, sm1.y, sm1.z, PALETTE.coralMid, 0.58);

      // Underside radial steel rib (offset downward slightly)
      lines.addSegment(
        a0.x * 0.985,
        a0.y - 1.35,
        a0.z * 0.985,
        a1.x * 0.985,
        a1.y - 1.15,
        a1.z * 0.985,
        PALETTE.coralDark,
        0.72,
      );
      if (s % 2 === 0) {
        lines.addSegment(a0.x, a0.y, a0.z, a0.x * 0.985, a0.y - 1.35, a0.z * 0.985, PALETTE.coralMid, 0.45);
      }
    }

    // Outer zigzag ring truss (connecting petal tip to neighboring valley)
    const outerTip = roofPoint(thetaMid, 1.0);
    const outerVal0 = roofPoint(theta0, 0.95);
    const outerVal1 = roofPoint(theta1, 0.95);
    lines.addSegment(outerVal0.x, outerVal0.y, outerVal0.z, outerTip.x, outerTip.y, outerTip.z, PALETTE.coralHot, 0.86);
    lines.addSegment(outerTip.x, outerTip.y, outerTip.z, outerVal1.x, outerVal1.y, outerVal1.z, PALETTE.coralHot, 0.86);

    // Lower zigzag flange on outer truss
    lines.addSegment(
      outerVal0.x * 0.96,
      outerVal0.y - 2.1,
      outerVal0.z * 0.96,
      outerTip.x * 0.96,
      outerTip.y - 2.1,
      outerTip.z * 0.96,
      PALETTE.coralMid,
      0.55,
    );
    lines.addSegment(
      outerTip.x * 0.96,
      outerTip.y - 2.1,
      outerTip.z * 0.96,
      outerVal1.x * 0.96,
      outerVal1.y - 2.1,
      outerVal1.z * 0.96,
      PALETTE.coralMid,
      0.55,
    );

    // Inner compression zigzag ring truss
    const innerMid = roofPoint(thetaMid, 0.04);
    const innerV0 = roofPoint(theta0, 0.0);
    const innerV1 = roofPoint(theta1, 0.0);
    lines.addSegment(innerV0.x, innerV0.y, innerV0.z, innerMid.x, innerMid.y - 0.8, innerMid.z, PALETTE.coral, 0.75);
    lines.addSegment(innerMid.x, innerMid.y - 0.8, innerMid.z, innerV1.x, innerV1.y, innerV1.z, PALETTE.coral, 0.75);
    lines.addSegment(innerV0.x, innerV0.y, innerV0.z, innerV1.x, innerV1.y, innerV1.z, PALETTE.coralHot, 0.8);

    // Inner floodlight strip (warm peach/white twinkle facing the pitch)
    const lightCount = stride(3);
    for (let l = 0; l < lightCount; l++) {
      const lt = theta0 + (l / lightCount) * (theta1 - theta0);
      const lp = roofPoint(lt, 0.01);
      pts.add(
        lp.x * 0.992,
        lp.y - 0.7,
        lp.z * 0.992,
        l % 2 === 0 ? PALETTE.warmWhite : PALETTE.peach,
        1.5,
        DOT_TWINKLE,
        rng(),
        KIND_STATIC,
        0,
        0,
        0,
        0.95,
      );
    }
  }

  // ---------------------------------------------------------------------------
  // 2. X-BRACED OUTER FACADE (48 bays, leaning wall, X trusses, node markers,
  //    10 lit entrance doors with canopies & stepped ramps)
  // ---------------------------------------------------------------------------
  const facadeBaseRx = 54.0;
  const facadeBaseRz = 38.0;
  const facadeTopRx = 60.8;
  const facadeTopRz = 43.2;
  const facadeTopY = 20.6;
  const facadeMidY = 10.6;

  const doorBays = new Set<number>([2, 7, 12, 16, 21, 26, 31, 36, 40, 45]);

  for (let b = 0; b < PETAL_COUNT; b++) {
    const t0 = (b / PETAL_COUNT) * TWO_PI;
    const t1 = ((b + 1) / PETAL_COUNT) * TWO_PI;
    const c0 = Math.cos(t0);
    const s0 = Math.sin(t0);
    const c1 = Math.cos(t1);
    const s1 = Math.sin(t1);

    const b0 = { x: c0 * facadeBaseRx, y: 0, z: s0 * facadeBaseRz };
    const b1 = { x: c1 * facadeBaseRx, y: 0, z: s1 * facadeBaseRz };
    const m0 = {
      x: c0 * (facadeBaseRx + (facadeTopRx - facadeBaseRx) * 0.52),
      y: facadeMidY,
      z: s0 * (facadeBaseRz + (facadeTopRz - facadeBaseRz) * 0.52),
    };
    const m1 = {
      x: c1 * (facadeBaseRx + (facadeTopRx - facadeBaseRx) * 0.52),
      y: facadeMidY,
      z: s1 * (facadeBaseRz + (facadeTopRz - facadeBaseRz) * 0.52),
    };
    const top0 = { x: c0 * facadeTopRx, y: facadeTopY, z: s0 * facadeTopRz };
    const top1 = { x: c1 * facadeTopRx, y: facadeTopY, z: s1 * facadeTopRz };

    // Leaning columns & horizontal beams
    lines.addSegment(b0.x, b0.y, b0.z, top0.x, top0.y, top0.z, PALETTE.coral, 0.72);
    lines.addSegment(b0.x, b0.y, b0.z, b1.x, b1.y, b1.z, PALETTE.coralDark, 0.85);
    lines.addSegment(m0.x, m0.y, m0.z, m1.x, m1.y, m1.z, PALETTE.coral, 0.65);
    lines.addSegment(top0.x, top0.y, top0.z, top1.x, top1.y, top1.z, PALETTE.coralHot, 0.8);

    // Upper & lower X trusses
    lines.addSegment(b0.x, b0.y, b0.z, m1.x, m1.y, m1.z, PALETTE.coralMid, 0.62);
    lines.addSegment(b1.x, b1.y, b1.z, m0.x, m0.y, m0.z, PALETTE.coralMid, 0.62);
    lines.addSegment(m0.x, m0.y, m0.z, top1.x, top1.y, top1.z, PALETTE.coralMid, 0.62);
    lines.addSegment(m1.x, m1.y, m1.z, top0.x, top0.y, top0.z, PALETTE.coralMid, 0.62);

    // Node markers at joints
    pts.add(b0.x, b0.y + 0.2, b0.z, PALETTE.coralHot, 1.5, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 0.9);
    pts.add(m0.x, m0.y, m0.z, PALETTE.peach, 1.55, DOT_CROSS, rng(), KIND_STATIC, 0, 0, 0, 0.95);
    pts.add(top0.x, top0.y, top0.z, PALETTE.coralHot, 1.65, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 1.0);

    // Facade dot fill along diagonals
    const diagDots = stride(4);
    for (let d = 1; d < diagDots; d++) {
      const f = d / diagDots;
      pts.add(
        THREE.MathUtils.lerp(b0.x, m1.x, f),
        THREE.MathUtils.lerp(b0.y, m1.y, f),
        THREE.MathUtils.lerp(b0.z, m1.z, f),
        PALETTE.coral,
        0.85,
        DOT_CROSS,
        rng(),
        KIND_STATIC,
        0,
        0,
        0,
        0.55,
      );
      pts.add(
        THREE.MathUtils.lerp(m0.x, top1.x, f),
        THREE.MathUtils.lerp(m0.y, top1.y, f),
        THREE.MathUtils.lerp(m0.z, top1.z, f),
        PALETTE.coral,
        0.85,
        DOT_ROUND,
        rng(),
        KIND_STATIC,
        0,
        0,
        0,
        0.52,
      );
    }

    // 10 lit entrance doors with canopies & stepped ramps
    if (doorBays.has(b)) {
      const tm = (t0 + t1) * 0.5;
      const cm = Math.cos(tm);
      const sm = Math.sin(tm);
      const tx = -sm;
      const tz = cm;
      const dx0 = cm * facadeBaseRx;
      const dz0 = sm * facadeBaseRz;

      // Doorway frame
      const doorW = 2.1;
      const doorH = 4.2;
      lines.addSegment(dx0 - tx * doorW, 0, dz0 - tz * doorW, dx0 - tx * doorW, doorH, dz0 - tz * doorW, PALETTE.peach, 0.92);
      lines.addSegment(dx0 + tx * doorW, 0, dz0 + tz * doorW, dx0 + tx * doorW, doorH, dz0 + tz * doorW, PALETTE.peach, 0.92);
      lines.addSegment(dx0 - tx * doorW, doorH, dz0 - tz * doorW, dx0 + tx * doorW, doorH, dz0 + tz * doorW, PALETTE.warmWhite, 0.95);

      // Lit doorway pixel glow
      for (let gx = -2; gx <= 2; gx++) {
        for (let gy = 0; gy < 3; gy++) {
          pts.add(
            dx0 + tx * gx * 0.68 + cm * 0.25,
            0.7 + gy * 1.25,
            dz0 + tz * gx * 0.68 + sm * 0.25,
            gy === 2 ? PALETTE.warmWhite : PALETTE.peach,
            1.35,
            DOT_SQUARE,
            rng(),
            KIND_STATIC,
            0,
            0,
            0,
            0.85,
          );
        }
      }

      // Canopy roof sticking outward
      const canOut = 4.2;
      const canW = 2.8;
      lines.addSegment(
        dx0 - tx * canW,
        doorH + 0.35,
        dz0 - tz * canW,
        dx0 - tx * canW + cm * canOut,
        doorH + 0.1,
        dz0 - tz * canW + sm * canOut,
        PALETTE.coralHot,
        0.9,
      );
      lines.addSegment(
        dx0 + tx * canW,
        doorH + 0.35,
        dz0 + tz * canW,
        dx0 + tx * canW + cm * canOut,
        doorH + 0.1,
        dz0 + tz * canW + sm * canOut,
        PALETTE.coralHot,
        0.9,
      );
      lines.addSegment(
        dx0 - tx * canW + cm * canOut,
        doorH + 0.1,
        dz0 - tz * canW + sm * canOut,
        dx0 + tx * canW + cm * canOut,
        doorH + 0.1,
        dz0 + tz * canW + sm * canOut,
        PALETTE.peach,
        0.95,
      );

      // Stepped approach ramp
      for (let step = 0; step < 5; step++) {
        const dist = 1.0 + step * 1.5;
        const stepY = Math.max(0.06, 0.72 - step * 0.15);
        lines.addSegment(
          dx0 - tx * canW + cm * dist,
          stepY,
          dz0 - tz * canW + sm * dist,
          dx0 + tx * canW + cm * dist,
          stepY,
          dz0 + tz * canW + sm * dist,
          PALETTE.coral,
          0.55 - step * 0.06,
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. 2-TIER SEATING BOWL (upper + lower, 12 radial stair aisles, vomitories,
  //    walkway + LED band, crowd phone-light twinkles, front wall + fence posts)
  // ---------------------------------------------------------------------------
  const bowlAzimuthCount = stride(120);
  const lowerRows = stride(7);
  const upperRows = stride(8);

  // Lower tier
  for (let row = 0; row < lowerRows; row++) {
    const f = row / Math.max(1, lowerRows - 1);
    const rx = THREE.MathUtils.lerp(33.2, 42.6, f);
    const rz = THREE.MathUtils.lerp(21.4, 29.0, f);
    const y = THREE.MathUtils.lerp(1.5, 8.1, f);

    for (let i = 0; i < bowlAzimuthCount; i++) {
      const ang = (i / bowlAzimuthCount) * TWO_PI;
      const aisleDist = Math.abs((((ang * 12) / TWO_PI) % 1) - 0.5);
      const isAisle = aisleDist < 0.055;
      const isVom = row >= lowerRows - 2 && Math.abs((((ang * 8) / TWO_PI + 0.5) % 1) - 0.5) < 0.07;
      if (isVom) continue;

      const x = Math.cos(ang) * rx;
      const z = Math.sin(ang) * rz;
      if (isAisle) {
        pts.add(x, y + 0.1, z, PALETTE.coralHot, 1.05, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 0.85);
      } else {
        const isPhoneLight = rng() < 0.08;
        pts.add(
          x,
          y + (isPhoneLight ? 0.55 : 0),
          z,
          isPhoneLight ? PALETTE.peach : rng() < 0.5 ? PALETTE.coral : PALETTE.coralMid,
          isPhoneLight ? 1.45 : 0.92,
          isPhoneLight ? DOT_TWINKLE : DOT_ROUND,
          rng(),
          KIND_STATIC,
          0,
          0,
          0,
          isPhoneLight ? 0.95 : 0.42 + f * 0.25,
        );
      }
    }
  }

  // Mid-tier walkway + bright LED band
  const ledCount = stride(144);
  for (let i = 0; i < ledCount; i++) {
    const a0 = (i / ledCount) * TWO_PI;
    const a1 = ((i + 1) / ledCount) * TWO_PI;
    const x0 = Math.cos(a0) * 43.4;
    const z0 = Math.sin(a0) * 29.8;
    const x1 = Math.cos(a1) * 43.4;
    const z1 = Math.sin(a1) * 29.8;
    lines.addSegment(x0, 8.65, z0, x1, 8.65, z1, PALETTE.coralHot, 0.88);
    if (i % 2 === 0) {
      pts.add(x0, 8.72, z0, i % 6 === 0 ? PALETTE.warmWhite : PALETTE.coralHot, 1.3, DOT_TWINKLE, rng(), KIND_STATIC, 0, 0, 0, 0.9);
    }
  }

  // Upper tier
  for (let row = 0; row < upperRows; row++) {
    const f = row / Math.max(1, upperRows - 1);
    const rx = THREE.MathUtils.lerp(44.2, 53.8, f);
    const rz = THREE.MathUtils.lerp(30.6, 38.2, f);
    const y = THREE.MathUtils.lerp(9.3, 17.6, f);

    for (let i = 0; i < bowlAzimuthCount; i++) {
      const ang = (i / bowlAzimuthCount) * TWO_PI;
      const aisleDist = Math.abs((((ang * 12) / TWO_PI) % 1) - 0.5);
      const isAisle = aisleDist < 0.05;
      const isVom = row >= 2 && row <= 4 && Math.abs((((ang * 12) / TWO_PI) % 1) - 0.5) < 0.06;
      if (isVom) continue;

      const x = Math.cos(ang) * rx;
      const z = Math.sin(ang) * rz;
      if (isAisle) {
        pts.add(x, y + 0.1, z, PALETTE.coralHot, 1.05, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 0.8);
      } else {
        const isPhoneLight = rng() < 0.095;
        pts.add(
          x,
          y + (isPhoneLight ? 0.55 : 0),
          z,
          isPhoneLight ? PALETTE.warmWhite : f > 0.6 ? PALETTE.coralMid : PALETTE.coral,
          isPhoneLight ? 1.45 : 0.95,
          isPhoneLight ? DOT_TWINKLE : DOT_ROUND,
          rng(),
          KIND_STATIC,
          0,
          0,
          0,
          isPhoneLight ? 0.95 : 0.36 + f * 0.25,
        );
      }
    }
  }

  // 12 radial stair aisle rails + front parapet wall & fence posts
  for (let s = 0; s < 12; s++) {
    const ang = ((s + 0.5) / 12) * TWO_PI;
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    lines.addSegment(c * 33.0, 1.5, sn * 21.2, c * 42.6, 8.1, sn * 29.0, PALETTE.coralHot, 0.52);
    lines.addSegment(c * 44.2, 9.3, sn * 30.6, c * 53.8, 17.6, sn * 38.2, PALETTE.coralHot, 0.48);
  }
  const fencePosts = 64;
  for (let i = 0; i < fencePosts; i++) {
    const a0 = (i / fencePosts) * TWO_PI;
    const a1 = ((i + 1) / fencePosts) * TWO_PI;
    const x0 = Math.cos(a0) * 32.8;
    const z0 = Math.sin(a0) * 21.0;
    const x1 = Math.cos(a1) * 32.8;
    const z1 = Math.sin(a1) * 21.0;
    lines.addSegment(x0, 0.0, z0, x0, 1.65, z0, PALETTE.coralMid, 0.7);
    lines.addSegment(x0, 1.65, z0, x1, 1.65, z1, PALETTE.coral, 0.68);
  }

  // ---------------------------------------------------------------------------
  // 4. 2 BIG PIXEL SCOREBOARDS (east & west ends with diamond/cross pattern & trusses)
  // ---------------------------------------------------------------------------
  for (const side of [-1, 1]) {
    const sx = side * 49.5;
    const halfW = 8.4;
    const botY = 13.8;
    const topY = 20.6;
    const cols = 15;
    const rows = 7;

    // Frame outline
    lines.addSegment(sx, botY, -halfW, sx, topY, -halfW, PALETTE.coralHot, 0.95);
    lines.addSegment(sx, botY, halfW, sx, topY, halfW, PALETTE.coralHot, 0.95);
    lines.addSegment(sx, botY, -halfW, sx, botY, halfW, PALETTE.coralHot, 0.95);
    lines.addSegment(sx, topY, -halfW, sx, topY, halfW, PALETTE.coralHot, 0.95);

    // Support truss struts back to upper structure
    for (const tz of [-halfW * 0.85, -halfW * 0.28, halfW * 0.28, halfW * 0.85]) {
      lines.addSegment(sx, botY, tz, sx + side * 4.8, 17.5, tz, PALETTE.coralMid, 0.7);
      lines.addSegment(sx, topY, tz, sx + side * 5.6, 21.5, tz, PALETTE.coralMid, 0.7);
      lines.addSegment(sx, botY, tz, sx + side * 5.6, 21.5, tz, PALETTE.coralDark, 0.75);
    }

    // Diamond/cross LED pixel matrix
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = c / (cols - 1) - 0.5;
        const v = r / (rows - 1) - 0.5;
        const px = sx - side * 0.28;
        const py = THREE.MathUtils.lerp(botY + 0.55, topY - 0.55, r / (rows - 1));
        const pz = u * halfW * 1.82;
        const diamond = Math.abs(Math.abs(u) * 2 + Math.abs(v) * 2 - 0.65) < 0.22;
        const cross = Math.abs(u) < 0.08 || Math.abs(v) < 0.16;
        const hot = diamond || cross;

        pts.add(
          px,
          py,
          pz,
          hot ? (diamond ? PALETTE.warmWhite : PALETTE.coralHot) : PALETTE.coralDark,
          hot ? 1.55 : 0.95,
          hot ? DOT_SQUARE : DOT_CROSS,
          rng(),
          KIND_STATIC,
          0,
          0,
          0,
          hot ? 0.98 : 0.45,
        );
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 5. 9-LANE RUNNING TRACK CAPSULE (a=19, r=10.5+l*0.62)
  //    Finish line, staggered start ticks, hurdle marks, relay zones, aPhase pulse
  // ---------------------------------------------------------------------------
  const trackA = 19.0;
  const laneStep = 0.62;
  const trackBaseR = 10.5;
  const laneSegments = stride(140);

  for (let l = 0; l <= 9; l++) {
    const r = trackBaseR + l * laneStep;
    const isBorder = l === 0 || l === 9;
    const col = isBorder ? PALETTE.coralHot : PALETTE.coral;
    const lineAlpha = isBorder ? 0.92 : 0.55;

    for (let i = 0; i < laneSegments; i++) {
      const t0 = i / laneSegments;
      const t1 = (i + 1) / laneSegments;
      const p0 = capsulePoint(trackA, r, t0);
      const p1 = capsulePoint(trackA, r, t1);
      lines.addSegment(p0.x, 0.08, p0.z, p1.x, 0.08, p1.z, col, lineAlpha, t0, t1, KIND_TRACK_PULSE);

      // Pulse carrier dots on lane centers
      if (l < 9 && i % (isBorder ? 1 : 2) === 0) {
        const pm = capsulePoint(trackA, r + laneStep * 0.5, t0);
        pts.add(
          pm.x,
          0.11,
          pm.z,
          l === 4 ? PALETTE.coralHot : PALETTE.coral,
          l === 4 ? 1.25 : 0.92,
          DOT_SQUARE,
          t0,
          KIND_TRACK_PULSE,
          0,
          0,
          0,
          0.78,
        );
      }
    }
  }

  // Finish line (home straight east end x=trackA, z>0)
  const finishInner = trackBaseR;
  const finishOuter = trackBaseR + 9 * laneStep;
  lines.addSegment(trackA, 0.14, finishInner, trackA, 0.14, finishOuter, PALETTE.warmWhite, 0.95);
  for (let k = 0; k < 18; k++) {
    const zf = THREE.MathUtils.lerp(finishInner, finishOuter, k / 17);
    pts.add(
      trackA + (k % 2 === 0 ? 0.18 : -0.18),
      0.16,
      zf,
      k % 2 === 0 ? PALETTE.warmWhite : PALETTE.coralHot,
      1.3,
      DOT_SQUARE,
      0.2,
      KIND_STATIC,
      0,
      0,
      0,
      1.0,
    );
  }

  // Staggered start ticks across all 9 lanes (400m stagger near east/west transition)
  for (let l = 0; l < 9; l++) {
    const r = trackBaseR + l * laneStep;
    const tStart = 0.02 + l * 0.011;
    const pi = capsulePoint(trackA, r, tStart);
    const po = capsulePoint(trackA, r + laneStep, tStart);
    lines.addSegment(pi.x, 0.13, pi.z, po.x, 0.13, po.z, PALETTE.peach, 0.9);
  }

  // Hurdle marks & relay exchange zones
  for (let h = 0; h < 10; h++) {
    const th = (h * 0.085 + 0.06) % 1;
    const pIn = capsulePoint(trackA, trackBaseR + 0.25, th);
    const pOut = capsulePoint(trackA, trackBaseR + 9 * laneStep - 0.25, th);
    lines.addSegment(pIn.x, 0.12, pIn.z, pOut.x, 0.12, pOut.z, PALETTE.coralMid, 0.45);
  }
  for (const rz of [0.25, 0.5, 0.75]) {
    const pA = capsulePoint(trackA, trackBaseR, rz);
    const pB = capsulePoint(trackA, trackBaseR + 9 * laneStep, rz);
    lines.addSegment(pA.x, 0.13, pA.z, pB.x, 0.13, pB.z, PALETTE.coralHot, 0.78);
    const pC = capsulePoint(trackA, trackBaseR, rz + 0.028);
    const pD = capsulePoint(trackA, trackBaseR + 9 * laneStep, rz + 0.028);
    lines.addSegment(pC.x, 0.13, pC.z, pD.x, 0.13, pD.z, PALETTE.coralHot, 0.78);
  }

  // ---------------------------------------------------------------------------
  // 6. FIELD + ATHLETICS FURNITURE (mowing stripes, centre circle, goals,
  //    long-jump pit, high-jump arc/mat, discus cage, shot circle,
  //    javelin/pole-vault runways, steeplechase water jump)
  // ---------------------------------------------------------------------------
  // Mowing stripes across infield
  const stripeSpacing = detailScale < 0.7 ? 2.4 : 1.65;
  for (let x = -18.5; x <= 18.5; x += 2.6) {
    const stripeIdx = Math.round((x + 20) / 2.6);
    const stripeCol = stripeIdx % 2 === 0 ? PALETTE.coralDark : PALETTE.coralMid;
    const stripeShade = stripeIdx % 2 === 0 ? 0.5 : 0.34;
    for (let z = -9.6; z <= 9.6; z += stripeSpacing) {
      pts.add(x, 0.03, z, stripeCol, 0.78, DOT_ROUND, rng(), KIND_STATIC, 0, 0, 0, stripeShade);
    }
  }

  // Pitch touchlines, halfway line, penalty boxes, centre circle
  lines.addSegment(-18.5, 0.09, -9.2, 18.5, 0.09, -9.2, PALETTE.coral, 0.5);
  lines.addSegment(-18.5, 0.09, 9.2, 18.5, 0.09, 9.2, PALETTE.coral, 0.5);
  lines.addSegment(-18.5, 0.09, -9.2, -18.5, 0.09, 9.2, PALETTE.coral, 0.5);
  lines.addSegment(18.5, 0.09, -9.2, 18.5, 0.09, 9.2, PALETTE.coral, 0.5);
  lines.addSegment(0, 0.09, -9.2, 0, 0.09, 9.2, PALETTE.coral, 0.5);

  const circleSegs = 32;
  for (let i = 0; i < circleSegs; i++) {
    const a0 = (i / circleSegs) * TWO_PI;
    const a1 = ((i + 1) / circleSegs) * TWO_PI;
    lines.addSegment(Math.cos(a0) * 3.8, 0.09, Math.sin(a0) * 3.8, Math.cos(a1) * 3.8, 0.09, Math.sin(a1) * 3.8, PALETTE.coralHot, 0.65);
  }

  // Goals at east & west ends
  for (const side of [-1, 1]) {
    const gx = side * 18.5;
    const gw = 2.6;
    const gh = 1.6;
    lines.addSegment(gx, 0.09, -gw, gx, gh, -gw, PALETTE.peach, 0.85);
    lines.addSegment(gx, 0.09, gw, gx, gh, gw, PALETTE.peach, 0.85);
    lines.addSegment(gx, gh, -gw, gx, gh, gw, PALETTE.peach, 0.85);
    lines.addSegment(gx, gh, -gw, gx + side * 0.9, 0.09, -gw, PALETTE.coralMid, 0.6);
    lines.addSegment(gx, gh, gw, gx + side * 0.9, 0.09, gw, PALETTE.coralMid, 0.6);
  }

  // Long-jump runway & sand pit (north inside straight)
  lines.addSegment(-14.0, 0.1, -8.3, 6.0, 0.1, -8.3, PALETTE.coralHot, 0.72);
  lines.addSegment(-14.0, 0.1, -7.5, 6.0, 0.1, -7.5, PALETTE.coralHot, 0.72);
  lines.addSegment(6.0, 0.1, -8.7, 11.2, 0.1, -8.7, PALETTE.peach, 0.8);
  lines.addSegment(6.0, 0.1, -7.1, 11.2, 0.1, -7.1, PALETTE.peach, 0.8);
  lines.addSegment(11.2, 0.1, -8.7, 11.2, 0.1, -7.1, PALETTE.peach, 0.8);
  for (let i = 0; i < 12; i++) {
    pts.add(6.4 + rng() * 4.4, 0.06, -8.5 + rng() * 1.2, PALETTE.peach, 0.95, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 0.55);
  }

  // High-jump arc & landing mat (west D-zone)
  for (let i = 0; i < 12; i++) {
    const a0 = -Math.PI * 0.45 + (i / 12) * Math.PI * 0.9;
    const a1 = -Math.PI * 0.45 + ((i + 1) / 12) * Math.PI * 0.9;
    lines.addSegment(-21.0 + Math.cos(a0) * 5.2, 0.1, Math.sin(a0) * 5.2, -21.0 + Math.cos(a1) * 5.2, 0.1, Math.sin(a1) * 5.2, PALETTE.coral, 0.6);
  }
  lines.addSegment(-24.8, 0.12, -2.2, -22.2, 0.12, -2.2, PALETTE.coralHot, 0.85);
  lines.addSegment(-24.8, 0.12, 2.2, -22.2, 0.12, 2.2, PALETTE.coralHot, 0.85);
  lines.addSegment(-24.8, 0.12, -2.2, -24.8, 0.12, 2.2, PALETTE.coralHot, 0.85);
  lines.addSegment(-22.2, 0.12, -2.2, -22.2, 0.12, 2.2, PALETTE.coralHot, 0.85);

  // Discus cage & shot-put circle
  const dcX = -12.5;
  const dcZ = 3.8;
  for (let i = 0; i < 14; i++) {
    const a0 = (i / 14) * Math.PI * 1.4 - 0.7;
    const a1 = ((i + 1) / 14) * Math.PI * 1.4 - 0.7;
    lines.addSegment(dcX + Math.cos(a0) * 2.1, 0.1, dcZ + Math.sin(a0) * 2.1, dcX + Math.cos(a1) * 2.1, 0.1, dcZ + Math.sin(a1) * 2.1, PALETTE.coralHot, 0.7);
    if (i % 2 === 0) {
      lines.addSegment(dcX + Math.cos(a0) * 2.1, 0.1, dcZ + Math.sin(a0) * 2.1, dcX + Math.cos(a0) * 2.1, 2.4, dcZ + Math.sin(a0) * 2.1, PALETTE.coralMid, 0.55);
    }
  }
  lines.addSegment(dcX, 0.1, dcZ, dcX + 13.5, 0.1, dcZ - 5.2, PALETTE.coralMid, 0.42);
  lines.addSegment(dcX, 0.1, dcZ, dcX + 13.5, 0.1, dcZ + 2.8, PALETTE.coralMid, 0.42);

  // Shot circle
  const spX = 12.2;
  const spZ = -3.8;
  for (let i = 0; i < 14; i++) {
    const a0 = (i / 14) * TWO_PI;
    const a1 = ((i + 1) / 14) * TWO_PI;
    lines.addSegment(spX + Math.cos(a0) * 1.25, 0.1, spZ + Math.sin(a0) * 1.25, spX + Math.cos(a1) * 1.25, 0.1, spZ + Math.sin(a1) * 1.25, PALETTE.peach, 0.75);
  }

  // Javelin & pole-vault runways
  lines.addSegment(-11.0, 0.1, 8.2, 12.0, 0.1, 8.2, PALETTE.coral, 0.65);
  lines.addSegment(-11.0, 0.1, 7.6, 12.0, 0.1, 7.6, PALETTE.coral, 0.65);
  lines.addSegment(22.0, 0.1, -6.5, 22.0, 0.1, 3.0, PALETTE.coralHot, 0.75);
  lines.addSegment(22.8, 0.1, -6.5, 22.8, 0.1, 3.0, PALETTE.coralHot, 0.75);

  // Steeplechase water jump pit (north-west bend)
  const wcX = -20.2;
  const wcZ = -10.8;
  lines.addSegment(wcX, 0.12, wcZ, wcX + 2.4, 0.12, wcZ, PALETTE.peach, 0.85);
  lines.addSegment(wcX, 0.12, wcZ - 2.1, wcX + 2.4, 0.12, wcZ - 2.1, PALETTE.peach, 0.85);
  lines.addSegment(wcX, 0.12, wcZ, wcX, 0.12, wcZ - 2.1, PALETTE.peach, 0.85);
  lines.addSegment(wcX + 2.4, 0.12, wcZ, wcX + 2.4, 0.12, wcZ - 2.1, PALETTE.peach, 0.85);

  // ---------------------------------------------------------------------------
  // 7. 8 LATTICE FLOODLIGHT MASTS (5x3 twinkling lamp heads, stay cables, anchors)
  // ---------------------------------------------------------------------------
  const mastAngles = [0.42, 1.12, 2.02, 2.72, 3.56, 4.26, 5.16, 5.86];
  const mastRx = 74.0;
  const mastRz = 54.0;
  const mastHeight = 49.0;

  for (const ang of mastAngles) {
    const mx = Math.cos(ang) * mastRx;
    const mz = Math.sin(ang) * mastRz;
    const toCenterX = -Math.cos(ang);
    const toCenterZ = -Math.sin(ang);
    const sideX = -toCenterZ;
    const sideZ = toCenterX;

    // 4-leg tapered lattice mast
    const tiers = 7;
    const baseHalf = 1.65;
    const topHalf = 0.65;
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      const y0 = f0 * mastHeight;
      const y1 = f1 * mastHeight;
      const h0 = THREE.MathUtils.lerp(baseHalf, topHalf, f0);
      const h1 = THREE.MathUtils.lerp(baseHalf, topHalf, f1);

      const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const;

      for (let c = 0; c < 4; c++) {
        const [cx0, cz0] = corners[c];
        const [cx1, cz1] = corners[(c + 1) % 4];
        // Leg
        lines.addSegment(mx + cx0 * h0, y0, mz + cz0 * h0, mx + cx0 * h1, y1, mz + cz0 * h1, PALETTE.coral, 0.78);
        // Ring brace
        lines.addSegment(mx + cx0 * h1, y1, mz + cz0 * h1, mx + cx1 * h1, y1, mz + cz1 * h1, PALETTE.coralMid, 0.58);
        // X-brace diagonal
        lines.addSegment(mx + cx0 * h0, y0, mz + cz0 * h0, mx + cx1 * h1, y1, mz + cz1 * h1, PALETTE.coralDark, 0.72);
      }
    }

    // 5×3 twinkling lamp head bank facing pitch
    const headBaseY = mastHeight + 0.8;
    for (let col = -2; col <= 2; col++) {
      for (let row = 0; row < 3; row++) {
        const lx = mx + sideX * col * 1.15 + toCenterX * 1.4;
        const ly = headBaseY + row * 1.25;
        const lz = mz + sideZ * col * 1.15 + toCenterZ * 1.4;
        pts.add(
          lx,
          ly,
          lz,
          row === 1 && Math.abs(col) <= 1 ? PALETTE.warmWhite : PALETTE.peach,
          2.6,
          DOT_TWINKLE,
          rng(),
          KIND_STATIC,
          0,
          0,
          0,
          1.0,
        );
      }
    }

    // Stay cables fanning from mast collar to roof outer rim
    for (const off of [-0.08, 0, 0.08]) {
      const rp = roofPoint(ang + off, 0.98);
      lines.addSegment(mx, mastHeight * 0.72, mz, rp.x, rp.y, rp.z, PALETTE.coralMid, 0.42);
    }

    // Ground anchor back-stays
    const ancX = mx - toCenterX * 15.0;
    const ancZ = mz - toCenterZ * 15.0;
    lines.addSegment(mx, mastHeight * 0.82, mz, ancX, 0.4, ancZ, PALETTE.coralDark, 0.7);
    pts.add(ancX, 0.35, ancZ, PALETTE.coralHot, 1.85, DOT_SQUARE, rng(), KIND_STATIC, 0, 0, 0, 0.88);
  }

  // ---------------------------------------------------------------------------
  // 8. GROUND PLAZA (faint dot plain, dashed rings, radial roads,
  //    120 sparse dot trees, dissolving square pixels biased east, sparse dust)
  // ---------------------------------------------------------------------------
  const plazaStep = detailScale < 0.7 ? 10.5 : 7.2;
  for (let x = -115; x <= 115; x += plazaStep) {
    for (let z = -92; z <= 92; z += plazaStep) {
      const er = Math.hypot(x / 63.0, z / 45.0);
      if (er < 0.95 || er > 1.85) continue;
      pts.add(
        x + (rng() - 0.5) * 1.4,
        0.02,
        z + (rng() - 0.5) * 1.4,
        PALETTE.coralDark,
        0.82,
        DOT_ROUND,
        rng(),
        KIND_STATIC,
        0,
        0,
        0,
        0.48 * (1.88 - er),
      );
    }
  }

  // Concentric dashed rings on ground plaza
  for (const ringScale of [1.14, 1.38, 1.62]) {
    const dashes = 48;
    for (let i = 0; i < dashes; i++) {
      if (i % 2 === 1) continue;
      const a0 = (i / dashes) * TWO_PI;
      const a1 = ((i + 0.7) / dashes) * TWO_PI;
      lines.addSegment(
        Math.cos(a0) * 60 * ringScale,
        0.05,
        Math.sin(a0) * 43 * ringScale,
        Math.cos(a1) * 60 * ringScale,
        0.05,
        Math.sin(a1) * 43 * ringScale,
        PALETTE.coralDark,
        0.65,
      );
    }
  }

  // Radial approach roads
  for (let r = 0; r < 8; r++) {
    const ang = (r / 8) * TWO_PI;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const tx = -s * 2.4;
    const tz = c * 2.4;
    lines.addSegment(c * 58 + tx, 0.04, s * 42 + tz, c * 112 + tx, 0.04, s * 84 + tz, PALETTE.coralDark, 0.62);
    lines.addSegment(c * 58 - tx, 0.04, s * 42 - tz, c * 112 - tx, 0.04, s * 84 - tz, PALETTE.coralDark, 0.62);
  }

  // 120 sparse dot trees ringing the plaza
  const treeCount = Math.round(120 * Math.max(0.6, detailScale));
  for (let i = 0; i < treeCount; i++) {
    const ang = rng() * TWO_PI;
    const radMul = 1.24 + rng() * 0.52;
    const tx = Math.cos(ang) * 58 * radMul;
    const tz = Math.sin(ang) * 42 * radMul;
    const height = 2.4 + rng() * 3.8;
    const dots = 3 + Math.floor(rng() * 3);
    for (let d = 0; d < dots; d++) {
      pts.add(
        tx + (rng() - 0.5) * 2.1,
        0.7 + (d / dots) * height,
        tz + (rng() - 0.5) * 2.1,
        d === dots - 1 ? PALETTE.coralMid : PALETTE.coralDark,
        1.15,
        DOT_ROUND,
        rng(),
        KIND_STATIC,
        0,
        0,
        0,
        0.48 + (d / dots) * 0.25,
      );
    }
  }

  // Dissolving square pixels biased east (+X)
  const dissolveCount = Math.round(540 * detailScale);
  for (let i = 0; i < dissolveCount; i++) {
    // Bias heavily toward east (-0.15..+0.15 rad plus broad eastern arc)
    const eastBias = rng() < 0.72 ? (rng() - 0.5) * 1.45 : rng() * TWO_PI;
    const u = 0.25 + rng() * 0.85;
    const rp = roofPoint(eastBias, u);
    const outX = Math.cos(eastBias);
    const outZ = Math.sin(eastBias);
    pts.add(
      rp.x,
      rp.y * (0.25 + 0.75 * rng()),
      rp.z,
      rng() < 0.35 ? PALETTE.coralHot : PALETTE.coral,
      1.2 + rng() * 1.8,
      DOT_SQUARE,
      rng(),
      KIND_DISSOLVE,
      outX * (0.85 + rng() * 1.6) + (eastBias < 1.2 && eastBias > -1.2 ? 0.95 : 0.15),
      0.15 + rng() * 0.65,
      outZ * (0.55 + rng() * 0.95),
      0.65 + rng() * 0.4,
    );
  }

  // Sparse atmospheric pixel dust
  const dustCount = Math.round(280 * detailScale);
  for (let i = 0; i < dustCount; i++) {
    pts.add(
      (rng() - 0.5) * 190,
      2.0 + rng() * 58,
      (rng() - 0.5) * 150,
      rng() < 0.2 ? PALETTE.peach : rng() < 0.65 ? PALETTE.coral : PALETTE.coralMid,
      1.0 + rng() * 1.2,
      rng() < 0.5 ? DOT_SQUARE : DOT_CROSS,
      rng(),
      KIND_DUST,
      0,
      0,
      0,
      0.45 + rng() * 0.45,
    );
  }

  // Shared uniforms between points & lines
  const uniforms: StadiumUniforms = {
    uTime: { value: 0 },
    uOpacity: { value: 1 },
    uDissolve: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uRayOrigin: { value: new THREE.Vector3(0, 120, 120) },
    uRayDir: { value: new THREE.Vector3(0, -0.7, -0.7).normalize() },
    uFlow: { value: 0 },
    uFlowSpeed: { value: 0 },
    uFlowRadius: { value: 24 },
    uTrackPulseSpeed: { value: 0.12 },
    uSizeScale: { value: detailScale < 0.7 ? 1.22 : 1.0 },
  };

  const pointGeo = pts.toGeometry();
  const pointMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: buildStadiumPointsVertexShader(),
    fragmentShader: buildStadiumPointsFragmentShader(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const pointsMesh = new THREE.Points(pointGeo, pointMat);
  pointsMesh.name = 'jln-stadium-points';
  pointsMesh.frustumCulled = false;

  const lineGeo = lines.toGeometry();
  const lineMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: buildStadiumLinesVertexShader(),
    fragmentShader: buildStadiumLinesFragmentShader(),
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const linesMesh = new THREE.LineSegments(lineGeo, lineMat);
  linesMesh.name = 'jln-stadium-lines';
  linesMesh.frustumCulled = false;

  const group = new THREE.Group();
  group.name = 'jln-stadium-group';
  group.add(linesMesh);
  group.add(pointsMesh);

  return {
    group,
    uniforms,
    pointCount: pts.sizes.length,
    lineVertexCount: lines.positions.length / 3,
    dispose: () => {
      pointGeo.dispose();
      pointMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
    },
  };
}
