import { useEffect, useRef } from 'react';

interface FireworksOverlayProps {
  active: boolean;
  continuous?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  flicker: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

const PALETTE = [
  '#FBBF24', // Ouro
  '#F59E0B', // Âmbar
  '#38BDF8', // Celeste
  '#34D399', // Esmeralda
  '#F87171', // Coral
  '#A78BFA', // Lavanda
  '#FEF08A', // Estrela
];

export function FireworksOverlay({
  active,
  continuous = false,
}: FireworksOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rockets: Rocket[] = [];
    const particles: Particle[] = [];

    const spawnBurst = (x: number, y: number, color: string, count = 64) => {
      const accent = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const speed = 2.1 + Math.random() * 5.2;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.012,
          color: i % 3 === 0 ? accent : color,
          size: 2.2 + Math.random() * 2.4,
          gravity: 0.065,
          flicker: Math.random() > 0.45,
        });
      }
      // Golden inner ring
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18;
        const speed = 1.2 + Math.random() * 1.4;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.018 + Math.random() * 0.01,
          color: '#FEF9C3',
          size: 2,
          gravity: 0.035,
          flicker: true,
        });
      }
    };

    const launchRocket = (customX?: number) => {
      const x =
        customX !== undefined
          ? customX
          : width * (0.14 + Math.random() * 0.72);
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -(11 + Math.random() * 4.5),
        targetY: height * (0.16 + Math.random() * 0.3),
        color,
        trail: [],
      });
    };

    // Initial celebratory salvo
    launchRocket(width * 0.25);
    launchRocket(width * 0.5);
    launchRocket(width * 0.75);
    const timers: number[] = [];
    if (!continuous) {
      timers.push(window.setTimeout(() => launchRocket(width * 0.35), 320));
      timers.push(window.setTimeout(() => launchRocket(width * 0.65), 480));
      timers.push(window.setTimeout(() => launchRocket(width * 0.5), 780));
    }

    let lastLaunch = performance.now();

    const animate = (now: number) => {
      ctx.clearRect(0, 0, width, height);

      if (continuous && now - lastLaunch > 950) {
        launchRocket();
        if (Math.random() > 0.55) {
          launchRocket();
        }
        lastLaunch = now;
      }

      // Update rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.14;

        // Draw trail
        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let t = 1; t < r.trail.length; t++) {
            ctx.lineTo(r.trail[t].x, r.trail[t].y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2.5;
          ctx.globalAlpha = 0.75;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = 1;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -0.8) {
          spawnBurst(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // Update particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= 0.978;
        p.vy *= 0.978;
        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const flickerAlpha = p.flicker
          ? p.alpha * (0.65 + Math.random() * 0.35)
          : p.alpha;
        ctx.globalAlpha = Math.max(0, flickerAlpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }

      ctx.globalAlpha = 1;

      if (continuous || rockets.length > 0 || particles.length > 0) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', resize);
    };
  }, [active, continuous]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
