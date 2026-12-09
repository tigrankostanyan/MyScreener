import React, { useEffect, useRef } from 'react';
import type { DockMode } from './landingFooterData';

export function AnimatedCtaChart({ mode }: { mode: DockMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const targetPointsRef = useRef<number[]>(mode.points);
  const currentPointsRef = useRef<number[]>([...mode.points]);
  const colorsRef = useRef({ accent: mode.accent, secondary: mode.secondaryAccent });

  useEffect(() => {
    targetPointsRef.current = mode.points;
    colorsRef.current = { accent: mode.accent, secondary: mode.secondaryAccent };
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let isVisible = false;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width || window.innerWidth;
      height = rect.height || 360;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });
    const startTime = performance.now();

    const draw = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(draw);
      const t = (performance.now() - startTime) * 0.001;
      const cur = currentPointsRef.current;
      const tgt = targetPointsRef.current;
      const { accent, secondary } = colorsRef.current;

      for (let i = 0; i < cur.length; i++) {
        cur[i] += (tgt[i] - cur[i]) * 0.07;
      }

      ctx.clearRect(0, 0, width, height);

      const n = cur.length;
      const stepX = width / (n - 1);
      const coords: { x: number; y: number }[] = [];

      for (let i = 0; i < n; i++) {
        const wave = Math.sin(t * 1.35 + i * 0.65) * 0.032 + Math.cos(t * 0.75 + i * 0.4) * 0.018;
        const val = Math.max(0.08, Math.min(0.92, cur[i] + wave));
        coords.push({
          x: i * stepX,
          y: height * (0.94 - val * 0.76),
        });
      }

      const areaGrad = ctx.createLinearGradient(0, height * 0.12, 0, height);
      areaGrad.addColorStop(0, `${accent}30`);
      areaGrad.addColorStop(0.55, `${secondary}12`);
      areaGrad.addColorStop(1, 'rgba(3, 5, 10, 0)');

      ctx.beginPath();
      ctx.moveTo(coords[0].x, height);
      for (let i = 0; i < n; i++) {
        ctx.lineTo(coords[i].x, coords[i].y);
      }
      ctx.lineTo(coords[n - 1].x, height);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const gx = coords[i].x;
        const gy = coords[i].y + 18 + Math.sin(t + i) * 4;
        if (i === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.strokeStyle = `${secondary}26`;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
      lineGrad.addColorStop(0, `${accent}44`);
      lineGrad.addColorStop(0.25, accent);
      lineGrad.addColorStop(0.55, secondary);
      lineGrad.addColorStop(0.85, accent);
      lineGrad.addColorStop(1, `${secondary}55`);

      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (i === 0) ctx.moveTo(coords[i].x, coords[i].y);
        else ctx.lineTo(coords[i].x, coords[i].y);
      }
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.9;
      ctx.lineJoin = 'round';
      ctx.stroke();

      const pulsePos = ((t * 0.16) % 1) * (n - 1);
      const pIdx = Math.min(n - 2, Math.floor(pulsePos));
      const frac = pulsePos - pIdx;
      const px = coords[pIdx].x + (coords[pIdx + 1].x - coords[pIdx].x) * frac;
      const py = coords[pIdx].y + (coords[pIdx + 1].y - coords[pIdx].y) * frac;

      const glow = ctx.createRadialGradient(px, py, 0, px, py, 16);
      glow.addColorStop(0, '#FFFFFF');
      glow.addColorStop(0.3, accent);
      glow.addColorStop(1, `${accent}00`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
    };

    const startLoop = () => {
      if (!rafId && isVisible) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          isVisible = entry.isIntersecting;
          if (isVisible) {
            startLoop();
          } else if (rafId) {
            window.cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { rootMargin: '160px 0px' }
      );
      io.observe(canvas);
    } else {
      isVisible = true;
      startLoop();
    }

    return () => {
      io?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] w-full overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full opacity-95"
      />
      <div className="absolute inset-y-0 left-0 w-24 sm:w-40 bg-gradient-to-r from-[#03050A] to-transparent" />
      <div className="absolute inset-y-0 right-0 w-24 sm:w-40 bg-gradient-to-l from-[#03050A] to-transparent" />
    </div>
  );
}
