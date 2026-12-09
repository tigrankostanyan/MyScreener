import React, { useEffect, useRef } from 'react';
import type { MotionValue } from 'motion/react';

interface KineticWaveCanvasProps {
  text: string;
  ariaLabel: string;
  scrollYProgress: MotionValue<number>;
}

interface CurveSample {
  x: number;
  y: number;
  angle: number;
  dist: number;
}

const VIEW_W = 1800;
const VIEW_H = 460;

// Exact cubic Bezier segments matching:
// M -320 255 C 140 320, 480 320, 900 255 C 1320 190, 1660 190, 2080 255 C 2320 292, 2520 292, 2760 255
const WAVE_SEGMENTS: readonly [number, number, number, number, number, number, number, number][] = [
  [-320, 255, 140, 320, 480, 320, 900, 255],
  [900, 255, 1320, 190, 1660, 190, 2080, 255],
  [2080, 255, 2320, 292, 2520, 292, 2760, 255],
];

function evalCubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function evalCubicDeriv(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * (p1 - p0) + 6 * u * t * (p2 - p1) + 3 * t * t * (p3 - p2);
}

const SAMPLES_PER_SEG = 200;
const CURVE_SAMPLES: CurveSample[] = (() => {
  const pts: CurveSample[] = [];
  let totalDist = 0;
  let prevX = WAVE_SEGMENTS[0][0];
  let prevY = WAVE_SEGMENTS[0][1];

  for (let s = 0; s < WAVE_SEGMENTS.length; s++) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = WAVE_SEGMENTS[s];
    const startStep = s === 0 ? 0 : 1;
    for (let i = startStep; i <= SAMPLES_PER_SEG; i++) {
      const t = i / SAMPLES_PER_SEG;
      const x = evalCubic(x0, x1, x2, x3, t);
      const y = evalCubic(y0, y1, y2, y3, t);
      const dx = evalCubicDeriv(x0, x1, x2, x3, t);
      const dy = evalCubicDeriv(y0, y1, y2, y3, t);
      totalDist += Math.hypot(x - prevX, y - prevY);
      pts.push({ x, y, angle: Math.atan2(dy, dx), dist: totalDist });
      prevX = x;
      prevY = y;
    }
  }
  return pts;
})();

const TOTAL_CURVE_LEN = CURVE_SAMPLES[CURVE_SAMPLES.length - 1].dist;

function sampleCurveAt(dist: number): CurveSample | null {
  if (dist < 0 || dist > TOTAL_CURVE_LEN) return null;
  let lo = 0;
  let hi = CURVE_SAMPLES.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (CURVE_SAMPLES[mid].dist < dist) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  if (lo === 0) return CURVE_SAMPLES[0];
  const a = CURVE_SAMPLES[lo - 1];
  const b = CURVE_SAMPLES[lo];
  const span = b.dist - a.dist || 1;
  const f = (dist - a.dist) / span;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    angle: a.angle + (b.angle - a.angle) * f,
    dist,
  };
}

const FONT_SPEC =
  '800 148px "Outfit", "Manrope Variable", -apple-system, BlinkMacSystemFont, sans-serif';

export function KineticWaveCanvas({
  text,
  ariaLabel,
  scrollYProgress,
}: KineticWaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    let textGrad: CanvasGradient | null = null;
    let guideGrad: CanvasGradient | null = null;
    let glyphOffsets: { ch: string; centerOffset: number }[] = [];
    let lastProgress = Number.NaN;

    const measureGlyphs = () => {
      ctx.font = FONT_SPEC;
      const chars = Array.from(text);
      const next: { ch: string; centerOffset: number }[] = [];
      let cursor = 0;
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const w = ctx.measureText(ch).width;
        const advance = w + 1 + (ch === ' ' ? 24 : 0);
        next.push({ ch, centerOffset: cursor + w * 0.5 });
        cursor += advance;
      }
      glyphOffsets = next;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = rect.width || window.innerWidth;
      cssH = rect.height || 320;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);

      // Match SVG preserveAspectRatio="xMidYMid meet" for viewBox="0 0 1800 460"
      scale = Math.min(cssW / VIEW_W, cssH / VIEW_H);
      offsetX = (cssW - VIEW_W * scale) * 0.5;
      offsetY = (cssH - VIEW_H * scale) * 0.5;

      textGrad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
      textGrad.addColorStop(0, '#BCEFFF');
      textGrad.addColorStop(0.35, '#24C4E8');
      textGrad.addColorStop(0.6, '#FFFFFF');
      textGrad.addColorStop(1, '#168FD6');

      guideGrad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
      guideGrad.addColorStop(0, 'rgba(22, 143, 214, 0)');
      guideGrad.addColorStop(0.25, 'rgba(36, 196, 232, 0.22)');
      guideGrad.addColorStop(0.5, 'rgba(188, 239, 255, 0.34)');
      guideGrad.addColorStop(0.75, 'rgba(36, 196, 232, 0.22)');
      guideGrad.addColorStop(1, 'rgba(22, 143, 214, 0)');

      measureGlyphs();
      lastProgress = Number.NaN;
      render(scrollYProgress.get());
    };

    const render = (progress: number) => {
      if (progress === lastProgress) return;
      lastProgress = progress;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Subtle guide wave (shifted +36px down, matching original SVG)
      ctx.save();
      ctx.translate(0, 36);
      ctx.beginPath();
      ctx.moveTo(WAVE_SEGMENTS[0][0], WAVE_SEGMENTS[0][1]);
      for (let s = 0; s < WAVE_SEGMENTS.length; s++) {
        const [, , x1, y1, x2, y2, x3, y3] = WAVE_SEGMENTS[s];
        ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
      }
      ctx.strokeStyle = guideGrad ?? '#24C4E8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Wavy text along curve (exact 94% -> -88% startOffset range)
      const startDist = ((94 - progress * 182) / 100) * TOTAL_CURVE_LEN;
      ctx.font = FONT_SPEC;
      ctx.fillStyle = textGrad ?? '#BCEFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      const minVisX = -offsetX / scale - 180;
      const maxVisX = (cssW - offsetX) / scale + 180;

      for (let i = 0; i < glyphOffsets.length; i++) {
        const { ch, centerOffset } = glyphOffsets[i];
        if (ch === ' ') continue;
        const pt = sampleCurveAt(startDist + centerOffset);
        if (!pt) continue;
        if (pt.x < minVisX || pt.x > maxVisX) continue;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }

      ctx.restore();
    };

    resize();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        measureGlyphs();
        lastProgress = Number.NaN;
        render(scrollYProgress.get());
      });
    }

    const unsubscribe = scrollYProgress.on('change', render);
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      unsubscribe();
      window.removeEventListener('resize', resize);
    };
  }, [text, scrollYProgress]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      className="w-full h-[240px] sm:h-[320px] lg:h-[380px] block"
    />
  );
}
