import type { SeasonId } from './seasons';

type Particle = { x: number; y: number; phase: number; depth: number };
// A small, serrated palmate silhouette reads as a leaf as it rolls edge-on.
const leaf = new Path2D(
  'M0 4L-1 1L-5 1L-3 -.2L-6 -2L-3 -2L-4.3 -5L-1.5 -3L0 -8L1.4 -3L4.7 -5L3.1 -2L6 -2.7L3.7 0L5.2 .7L1 .9Z M0 1L1 5L.5 5Z',
);
export function atmosphere(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  let season: SeasonId = 'autumn',
    width = 1,
    height = 1,
    clock = 0,
    prev = 0,
    frame = 0,
    visible = true,
    enabled = true;
  let particles: Particle[] = [];
  function reset() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(88, Math.max(25, width / 13)));
    particles = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      depth: 0.24 + Math.random() * 0.76,
    }));
  }
  function draw(now: number) {
    if (!ctx) return;
    if (prev && now - prev < 32) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const delta = prev ? Math.min(0.12, (now - prev) / 1000) : 0;
    prev = now;
    clock += delta;
    ctx.clearRect(0, 0, width, height);
    for (const [i, p] of particles.entries()) {
      const drift = Math.sin(clock * 0.7 + p.phase);
      const d = p.depth;
      if (season === 'autumn' && i % 5 !== 0) {
        p.y += delta * (0.36 + 0.7 * d);
        p.x -= delta * 0.032 * d;
        const x = p.x * width,
          y = p.y * height;
        ctx.strokeStyle = 'rgba(171,215,241,' + (0.06 + d * 0.13) + ')';
        ctx.lineWidth = 0.5 + d * 0.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 1.8 * d, y + 10 * d);
        ctx.stroke();
      } else if (season === 'autumn') {
        p.y += delta * (0.045 + 0.08 * d);
        p.x -= delta * (0.023 + 0.012 * drift);
        ctx.save();
        ctx.translate(p.x * width + drift * 13, p.y * height);
        ctx.rotate(p.phase + clock * 0.9 + d);
        ctx.scale(d * (0.45 + Math.abs(Math.sin(clock * 1.3 + p.phase)) * 0.65), d);
        ctx.globalAlpha = 0.83;
        ctx.fillStyle = i % 2 ? '#f57635' : '#db4a25';
        ctx.fill(leaf);
        ctx.restore();
      } else if (season === 'winter') {
        p.y += delta * (0.04 + 0.1 * d);
        p.x -= delta * 0.017 * d;
        ctx.fillStyle = 'rgba(225,247,255,' + (0.22 + d * 0.6) + ')';
        ctx.beginPath();
        ctx.arc(p.x * width + drift * 12, p.y * height, 0.55 + d * 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (i % 2) continue;
        p.y -= delta * (0.009 + 0.018 * d);
        p.x += delta * 0.006;
        const x = p.x * width + drift * 17,
          y = p.y * height + Math.cos(clock * 0.45 + p.phase) * 8;
        const glow = Math.max(0, Math.sin(clock * (season === 'summer' ? 1.5 : 0.65) + p.phase));
        if (season === 'summer') {
          const halo = ctx.createRadialGradient(x, y, 0, x, y, 3.5 + d * 3);
          halo.addColorStop(0, 'rgba(233,255,140,' + glow * 0.82 + ')');
          halo.addColorStop(0.35, 'rgba(210,245,123,' + glow * 0.38 + ')');
          halo.addColorStop(1, 'rgba(190,239,112,0)');
          ctx.fillStyle = halo;
          ctx.fillRect(x - 7, y - 7, 14, 14);
        } else {
          ctx.fillStyle = 'rgba(255,227,178,' + (0.12 + glow * 0.5) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 0.4 + d, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (p.y > 1.06) {
        p.y = -0.04;
        p.x = Math.random();
      } else if (p.y < -0.06) {
        p.y = 1.02;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.04;
      else if (p.x > 1.05) p.x = -0.04;
    }
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    prev = 0;
    if (ctx && enabled && visible && !document.hidden) frame = requestAnimationFrame(draw);
    else ctx?.clearRect(0, 0, width, height);
  }
  new ResizeObserver(reset).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting);
    sync();
  }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  reset();
  sync();
  return {
    setSeason(id: SeasonId) {
      season = id;
      clock = 0;
      reset();
      sync();
    },
    setEnabled(value: boolean) {
      enabled = value;
      sync();
    },
  };
}
