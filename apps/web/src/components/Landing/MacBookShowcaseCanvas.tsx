import React, { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n';
import { buildMacBookScene, lerp, smoothstep } from './macbookScene';

interface MacBookShowcaseCanvasProps {
  progressRef: React.MutableRefObject<number>;
}

export function MacBookShowcaseCanvas({ progressRef }: MacBookShowcaseCanvasProps) {
  const { locale } = useI18n();
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || typeof window === 'undefined') return;

    let cancelled = false;
    let rafId = 0;
    let cleanup: (() => void) | null = null;

    Promise.all([
      import('three'),
      import('three/examples/jsm/environments/RoomEnvironment.js'),
      import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
    ]).then(([THREE, { RoomEnvironment }, { RoundedBoxGeometry }]) => {
      if (cancelled || !container) return;

      const handle = buildMacBookScene(
        THREE,
        RoomEnvironment,
        RoundedBoxGeometry,
        container,
        locale
      );
      const {
        scene,
        camera,
        renderer,
        laptopGroup,
        lidPivot,
        screenGlowLight,
        dashTex,
        drawDash,
        renderScreenRT,
        dispose,
      } = handle;

      let currentProgress = 0;
      let mouseX = 0;
      let mouseY = 0;
      let smoothMouseX = 0;
      let smoothMouseY = 0;
      let lastCanvasRedraw = 0;
      let lastFrameMs = performance.now();
      let visible = true;
      let lastProgress = progressRef.current;
      let lastMoveMs = 0;

      const onPointer = (e: PointerEvent) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 0.18;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 0.10;
      };

      const onResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
        },
        { threshold: 0 }
      );
      io.observe(container);

      window.addEventListener('pointermove', onPointer, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });

      const startTime = performance.now();
      const lookTarget = new THREE.Vector3(0, 0.52, -0.5);

      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        const nowMs = performance.now();
        const t = (nowMs - startTime) * 0.001;

        if (!visible) {
          lastFrameMs = nowMs;
          return;
        }
        const dt = Math.min((nowMs - lastFrameMs) / 1000, 0.05);
        lastFrameMs = nowMs;

        const target = progressRef.current;
        if (Math.abs(target - lastProgress) > 0.0002) lastMoveMs = nowMs;
        lastProgress = target;
        if (nowMs - lastMoveMs > 300 && nowMs - lastCanvasRedraw > 180) {
          lastCanvasRedraw = nowMs;
          drawDash(t);
          dashTex.needsUpdate = true;
          renderScreenRT();
        }

        const k = 1 - Math.exp(-dt * 15);
        currentProgress += (target - currentProgress) * k;
        const km = 1 - Math.exp(-dt * 4);
        smoothMouseX += (mouseX - smoothMouseX) * km;
        smoothMouseY += (mouseY - smoothMouseY) * km;

        const p = currentProgress;
        const openT = smoothstep(0.06, 0.46, p);
        const diveT = smoothstep(0.44, 0.88, p);

        lidPivot.rotation.x = lerp(lerp(1.34, -0.05, openT), 0.0, diveT);
        screenGlowLight.intensity = openT * 1.15 * (1 - diveT * 0.75);

        const mouseDamp = 1 - diveT;
        laptopGroup.rotation.y = lerp(-0.22, 0.0, openT) + smoothMouseX * 0.32 * mouseDamp;
        laptopGroup.rotation.x = lerp(0.14, 0.0, openT) + smoothMouseY * 0.14 * mouseDamp;
        laptopGroup.position.y = lerp(-0.62, -0.66, openT);

        const camZ = lerp(lerp(6.45, 5.35, openT), 1.04, diveT);
        const camY = lerp(lerp(1.35, 0.86, openT), 0.59, diveT);
        camera.position.set(0, camY, camZ);

        lookTarget.set(
          0,
          lerp(lerp(0.28, 0.56, openT), 0.59, diveT),
          lerp(-0.4, -1.12, diveT)
        );
        camera.lookAt(lookTarget);

        renderer.render(scene, camera);
      };

      animate();

      cleanup = () => {
        window.cancelAnimationFrame(rafId);
        io.disconnect();
        window.removeEventListener('pointermove', onPointer);
        window.removeEventListener('resize', onResize);
        dispose();
      };
    });

    return () => {
      cancelled = true;
      if (cleanup) cleanup();
    };
  }, [progressRef, locale]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10"
    />
  );
}
