import { useEffect, useRef } from 'react';

/**
 * Seasonal snowfall drawn on one <canvas> over the hero photograph.
 *
 * - Time-based: flakes move by elapsed milliseconds, so speed is the same at
 *   30, 60 or 120 Hz and after a dropped frame.
 * - Cheap: device pixel ratio capped at 1.5; flake count scales with the
 *   canvas area and drops on devices reporting few CPU cores or little memory
 *   (and on Save-Data). A frame-time watchdog halves the count when the
 *   average frame takes longer than ~24 ms.
 * - Stops when it cannot be seen: tab hidden, hero scrolled out of view,
 *   `prefers-reduced-motion`, or the shopper's own toggle (`running` = false).
 * - Never intercepts input (`pointer-events: none` in CSS) and never changes
 *   layout (the canvas is absolutely positioned inside the hero).
 */
export interface SnowfallProps {
  running: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vy: number; // px per ms
  drift: number; // horizontal sway amplitude, px
  phase: number;
  alpha: number;
}

const MAX_DPR = 1.5;

function deviceBudget(): number {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return 0.35;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  if (cores <= 2 || mem <= 2) return 0.4;
  if (cores <= 4 || mem <= 4) return 0.7;
  return 1;
}

export function Snowfall({ running }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;
    let budget = deviceBudget();
    // Frame-time watchdog: exponential moving average of frame durations.
    let avgFrame = 16.7;
    let framesSinceAdapt = 0;

    const makeFlake = (anywhere: boolean): Flake => {
      const r = 0.6 + Math.random() * 1.9;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -r * 2,
        r,
        vy: 0.012 + r * 0.011, // bigger flakes fall faster (parallax depth)
        drift: 6 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.5,
      };
    };

    const targetCount = () => Math.round(Math.min(160, (width * height) / 9000) * budget);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = targetCount();
      flakes = flakes.slice(0, n);
      while (flakes.length < n) flakes.push(makeFlake(true));
    };

    const draw = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(now - last, 64) : 16.7;
      last = now;

      avgFrame = avgFrame * 0.95 + dt * 0.05;
      if (++framesSinceAdapt > 90 && avgFrame > 24 && budget > 0.2) {
        budget = budget / 2;
        flakes = flakes.slice(0, targetCount());
        framesSinceAdapt = 0;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      const t = now / 1000;
      for (const f of flakes) {
        f.y += f.vy * dt;
        if (f.y - f.r > height) {
          Object.assign(f, makeFlake(false));
        }
        const x = f.x + Math.sin(t * 0.6 + f.phase) * f.drift;
        ctx.globalAlpha = f.alpha;
        ctx.beginPath();
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(draw);
      }
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    const onReduce = () => {
      if (reduce.matches) {
        stop();
        ctx.clearRect(0, 0, width, height);
      } else start();
    };
    reduce.addEventListener('change', onReduce);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reduce.removeEventListener('change', onReduce);
      ctx.clearRect(0, 0, width, height);
    };
  }, [running]);

  return <canvas ref={canvasRef} className="nx-snow" aria-hidden="true" data-running={running} />;
}
