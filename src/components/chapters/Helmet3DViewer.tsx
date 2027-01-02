import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface Helmet3DViewerProps {
  className?: string;
  fallbackSrc?: string;
}

const HELMET_URL = '/assets/helmet/f1-helmet.glb';
const SHELL_MATTE_HEX = 0x100504;
const WIRE_CORAL_HEX = 0xf0654a;
const WIRE_DIM_HEX = 0x7a2216;

function disposeMaterialTextures(mat: THREE.Material): void {
  const rec = mat as unknown as Record<string, unknown>;
  for (const key of Object.keys(rec)) {
    const val = rec[key];
    if (val instanceof THREE.Texture) val.dispose();
  }
}

export const Helmet3DViewer: React.FC<Helmet3DViewerProps> = ({
  className = '',
  fallbackSrc = '/assets/images/helmet-coral.jpg',
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'fallback'>('idle');
  const [inView, setInView] = useState(false);

  // Lazy-mount WebGL only when near the viewport
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const reducedMotion = Boolean(
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setStatus('fallback');
      return;
    }

    setStatus('loading');
    const getSize = () => ({
      w: Math.max(1, wrap.clientWidth || 320),
      h: Math.max(1, wrap.clientHeight || 280),
    });

    const initial = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(initial.w, initial.h, false);
    renderer.setClearColor(0x050505, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initial.w / initial.h, 0.1, 100);
    camera.position.set(0, 0.25, 4.1);

    const pivot = new THREE.Group();
    scene.add(pivot);

    // Subtle coral technical pedestal ring under the helmet
    const ringGeo = new THREE.RingGeometry(0.95, 0.98, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: WIRE_DIM_HEX,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -0.92;
    pivot.add(ring);

    // Inner cross tick lines
    const tickGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.18, -0.92, 0),
      new THREE.Vector3(1.18, -0.92, 0),
      new THREE.Vector3(0, -0.92, -1.18),
      new THREE.Vector3(0, -0.92, 1.18),
    ]);
    const tickMat = new THREE.LineBasicMaterial({
      color: WIRE_CORAL_HEX,
      transparent: true,
      opacity: 0.35,
    });
    const ticks = new THREE.LineSegments(tickGeo, tickMat);
    pivot.add(ticks);

    // Interactive drag-to-orbit state
    let rotY = -0.52;
    let targetRotY = -0.52;
    let rotX = 0.08;
    let targetRotX = 0.08;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let idleTimer = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      idleTimer = 3.5;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      targetRotY += dx * 0.011;
      targetRotX = Math.max(-0.45, Math.min(0.55, targetRotX + dy * 0.008));
      idleTimer = 3.5;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    const solidMat = new THREE.MeshBasicMaterial({
      color: SHELL_MATTE_HEX,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: WIRE_CORAL_HEX,
      transparent: true,
      opacity: 0.94,
    });

    let disposed = false;
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);

    gltfLoader.load(
      HELMET_URL,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const pendingEdges: Array<{ mesh: THREE.Mesh; edges: THREE.LineSegments }> = [];

        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const oldMats = Array.isArray(obj.material) ? obj.material : [obj.material];
            oldMats.forEach((m) => {
              disposeMaterialTextures(m);
              m.dispose();
            });
            obj.material = solidMat;
            const edgesGeo = new THREE.EdgesGeometry(obj.geometry, 14);
            const edges = new THREE.LineSegments(edgesGeo, edgeMat);
            pendingEdges.push({ mesh: obj, edges });
          }
        });
        for (const item of pendingEdges) {
          item.mesh.add(item.edges);
        }

        // Normalize helmet scale & center cleanly inside view
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 1.95 / maxDim;
        model.scale.setScalar(scale);

        model.updateMatrixWorld(true);
        const sBox = new THREE.Box3().setFromObject(model);
        const sCenter = new THREE.Vector3();
        sBox.getCenter(sCenter);
        model.position.sub(sCenter);
        model.position.y += 0.04;

        pivot.add(model);
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('fallback');
      }
    );

    const resizeObserver = new ResizeObserver(() => {
      const { w, h } = getSize();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(wrap);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setStatus('fallback');
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);

    let rafId = 0;
    let lastTime = performance.now();
    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      if (!dragging && !reducedMotion) {
        if (idleTimer > 0) {
          idleTimer -= dt;
        } else {
          targetRotY += dt * 0.42;
        }
      }
      const damp = 1 - Math.exp(-8 * dt);
      rotY += (targetRotY - rotY) * damp;
      rotX += (targetRotX - rotX) * damp;
      pivot.rotation.y = rotY;
      pivot.rotation.x = rotX;

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      pivot.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
        }
      });
      solidMat.dispose();
      edgeMat.dispose();
      ringMat.dispose();
      tickMat.dispose();
      dracoLoader.dispose();
      renderer.dispose();
    };
  }, [inView]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '1 / 1',
        background: '#050505',
        overflow: 'hidden',
        touchAction: 'none',
        cursor: status === 'ready' ? 'grab' : 'default',
      }}
      aria-label="Interactive 3D coral wireframe racing helmet"
    >
      {status === 'fallback' ? (
        <img
          src={fallbackSrc}
          alt="KINETIC PRIX coral crosshatch racing helmet edition"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <>
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
          {status !== 'ready' && (
            <img
              src={fallbackSrc}
              alt="Loading 3D helmet"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.32,
                pointerEvents: 'none',
              }}
            />
          )}
          <div
            className="mono"
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              fontSize: 12,
              color: '#E4573D',
              padding: '4px 8px',
              background: 'rgba(5, 5, 5, 0.9)',
              border: '1px solid #3A3533',
              pointerEvents: 'none',
            }}
          >
            3D HELMET · {status.toUpperCase()}
          </div>
          <div
            className="mono"
            style={{
              position: 'absolute',
              bottom: 10,
              right: 10,
              fontSize: 12,
              color: '#C4BEB8',
              padding: '4px 8px',
              background: 'rgba(5, 5, 5, 0.9)',
              border: '1px solid #2A2625',
              pointerEvents: 'none',
            }}
          >
            DRAG TO ROTATE
          </div>
        </>
      )}
    </div>
  );
};
