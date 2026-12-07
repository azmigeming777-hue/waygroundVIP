import React, { useEffect, useRef } from 'react';
import { GodStyleId } from '../types';

interface GodInteractiveBackdropProps {
  godStyle: GodStyleId;
  isQuizActive?: boolean;
  paused?: boolean;
  compact?: boolean;
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  len: number; // for rain streaks / sparks
  alpha: number;
  phase: number;
  phaseSpeed: number;
  rot: number;
  rotSpeed: number;
  color: string;
  isWhite: boolean;
}

interface LightningBolt {
  segments: Array<{ x1: number; y1: number; x2: number; y2: number; width: number }>;
  alpha: number;
  flashAlpha: number;
}

interface Meteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  alpha: number;
  color: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
  color: string;
}

interface Burst {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

/**
 * Lightweight, ultra-smooth interactive canvas backdrop exclusively for GOD accounts.
 * Every GOD color has its own unmistakably distinct elemental weather / particle physics:
 *  - inferno-red    : Rising fire embers, hot glowing sparks & flame wisps
 *  - celestial-blue : Slanted thunderstorm rain streaks + branching lightning bolts + water splash ripples
 *  - emerald-venom  : Drifting luminous fireflies & glowing neon forest spores
 *  - solar-gold     : Shimmering golden starlight dust & twinkling 4-point solar stars
 *  - abyss-violet   : Twinkling cosmic galaxy stars + diagonal shooting stars / meteors
 *  - frost-cyan     : Gentle falling snow + rotating 6-branch ice snowflakes
 *  - sakura-phantom : Fluttering pink & white sakura blossom petals
 */
export const GodInteractiveBackdrop: React.FC<GodInteractiveBackdropProps> = React.memo(
  ({ godStyle, isQuizActive = false, paused = false, compact = false, className = '' }) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const styleRef = useRef<GodStyleId>(godStyle);
    const quizActiveRef = useRef<boolean>(isQuizActive);
    const pausedRef = useRef<boolean>(paused);

    styleRef.current = godStyle;
    quizActiveRef.current = isQuizActive;
    pausedRef.current = paused;

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d', { alpha: true });
      if (!ctx) return;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      let width = 0;
      let height = 0;
      let dpr = 1;
      let rafId = 0;
      let lastTime = 0;

      const pointer = { x: -9999, y: -9999, active: false };
      let particles: Particle[] = [];
      let bolts: LightningBolt[] = [];
      let meteors: Meteor[] = [];
      const ripples: Ripple[] = [];
      const bursts: Burst[] = [];

      let nextLightningAt = performance.now() + 1800 + Math.random() * 2400;
      let nextMeteorAt = performance.now() + 1100 + Math.random() * 1800;

      const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

      const getPalette = (style: GodStyleId) => {
        switch (style) {
          case 'inferno-red':
            return {
              colors: ['#ff3b30', '#ff6b1a', '#fbbf24', '#f97316'],
              whites: ['#ffffff', '#fff7e6', '#fef08a'],
              ripple: '#ff7a18',
            };
          case 'celestial-blue':
            return {
              colors: ['#38bdf8', '#60a5fa', '#93c5fd', '#7dd3fc'],
              whites: ['#ffffff', '#e0f2fe', '#f0f9ff'],
              ripple: '#7dd3fc',
            };
          case 'emerald-venom':
            return {
              colors: ['#34d399', '#10b981', '#a3e635', '#6ee7b7'],
              whites: ['#ffffff', '#ecfdf5', '#f7fee7'],
              ripple: '#34d399',
            };
          case 'solar-gold':
            return {
              colors: ['#fde047', '#fbbf24', '#f59e0b', '#fef08a'],
              whites: ['#ffffff', '#fffbeb', '#fef9c3'],
              ripple: '#fde047',
            };
          case 'abyss-violet':
            return {
              colors: ['#c084fc', '#a855f7', '#e879f9', '#818cf8'],
              whites: ['#ffffff', '#f5f3ff', '#ede9fe'],
              ripple: '#d8b4fe',
            };
          case 'frost-cyan':
            return {
              colors: ['#67e8f9', '#22d3ee', '#a5f3fc', '#bae6fd'],
              whites: ['#ffffff', '#f0fdfa', '#ecfeff'],
              ripple: '#a5f3fc',
            };
          case 'divine-white':
            return {
              colors: ['#ffffff', '#f8fafc', '#e2e8f0', '#cbd5e1'],
              whites: ['#ffffff', '#f8fafc', '#f1f5f9'],
              ripple: '#ffffff',
            };
          case 'titanium-ash':
            return {
              colors: ['#d4d4d8', '#a1a1aa', '#71717a', '#e4e4e7'],
              whites: ['#fafafa', '#e4e4e7', '#d4d4d8'],
              ripple: '#d4d4d8',
            };
          case 'obsidian-black':
            return {
              colors: ['#18181b', '#27272a', '#52525b', '#d4d4d8'],
              whites: ['#f4f4f5', '#e4e4e7', '#a1a1aa'],
              ripple: '#e4e4e7',
            };
          case 'sakura-phantom':
          default:
            return {
              colors: ['#f472b6', '#fb7185', '#f9a8d4', '#fda4af'],
              whites: ['#ffffff', '#fff1f2', '#fdf2f8'],
              ripple: '#f9a8d4',
            };
        }
      };

      const createParticle = (style: GodStyleId, randomY: boolean): Particle => {
        const pal = getPalette(style);
        const isWhite = Math.random() < (style === 'frost-cyan' ? 0.62 : style === 'celestial-blue' ? 0.35 : 0.38);
        const color = isWhite ? pick(pal.whites) : pick(pal.colors);
        const x = Math.random() * (width || 800);
        const y = randomY ? Math.random() * (height || 600) : 0;

        if (style === 'celestial-blue') {
          // Fast diagonal rain streak
          const speed = compact ? 5.5 + Math.random() * 4.5 : 8.5 + Math.random() * 6.5;
          return {
            x,
            y: randomY ? y : -25 - Math.random() * 60,
            vx: -speed * 0.24,
            vy: speed,
            size: 1.0 + Math.random() * 0.8,
            len: compact ? 10 + Math.random() * 10 : 14 + Math.random() * 16,
            alpha: 0.3 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.04,
            rot: 0,
            rotSpeed: 0,
            color,
            isWhite,
          };
        }

        if (style === 'inferno-red' || style === 'obsidian-black') {
          // Rising fiery embers / eclipse shadow wisps
          const rise = compact ? 0.8 + Math.random() * 1.4 : 1.1 + Math.random() * 2.1;
          return {
            x,
            y: randomY ? y : (height || 600) + 12 + Math.random() * 30,
            vx: (Math.random() - 0.45) * 0.7,
            vy: -rise,
            size: compact ? 1.5 + Math.random() * 2.4 : 1.8 + Math.random() * 3.0,
            len: 4 + Math.random() * 7,
            alpha: 0.45 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.05 + Math.random() * 0.06,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.04,
            color,
            isWhite,
          };
        }

        if (style === 'frost-cyan') {
          // Falling gentle snow & crystal flakes
          const fall = compact ? 0.5 + Math.random() * 0.9 : 0.65 + Math.random() * 1.25;
          return {
            x,
            y: randomY ? y : -14,
            vx: -0.25 + Math.random() * 0.5,
            vy: fall,
            size: compact ? 1.6 + Math.random() * 2.6 : 1.8 + Math.random() * 3.4,
            len: 0,
            alpha: 0.45 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.025 + Math.random() * 0.03,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.025,
            color,
            isWhite,
          };
        }

        if (style === 'sakura-phantom') {
          // Swaying fluttering sakura petals
          return {
            x,
            y: randomY ? y : -16,
            vx: 0.35 + Math.random() * 0.65,
            vy: compact ? 0.6 + Math.random() * 0.9 : 0.75 + Math.random() * 1.15,
            size: compact ? 2.6 + Math.random() * 2.6 : 3.2 + Math.random() * 3.6,
            len: 0,
            alpha: 0.5 + Math.random() * 0.45,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.03 + Math.random() * 0.03,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.04,
            color,
            isWhite,
          };
        }

        if (style === 'emerald-venom') {
          // Floating glowing fireflies / toxic neon spores
          return {
            x,
            y: randomY ? y : Math.random() * (height || 600),
            vx: (Math.random() - 0.5) * 0.65,
            vy: -0.25 - Math.random() * 0.5,
            size: compact ? 1.8 + Math.random() * 2.4 : 2.0 + Math.random() * 3.2,
            len: 0,
            alpha: 0.35 + Math.random() * 0.55,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.04 + Math.random() * 0.05,
            rot: 0,
            rotSpeed: 0,
            color,
            isWhite,
          };
        }

        if (style === 'abyss-violet') {
          // Cosmic twinkling starfield
          return {
            x,
            y: randomY ? y : Math.random() * (height || 600),
            vx: (Math.random() - 0.5) * 0.14,
            vy: (Math.random() - 0.5) * 0.14,
            size: compact ? 1.1 + Math.random() * 2.0 : 1.2 + Math.random() * 2.5,
            len: 0,
            alpha: 0.35 + Math.random() * 0.6,
            phase: Math.random() * Math.PI * 2,
            phaseSpeed: 0.035 + Math.random() * 0.05,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.015,
            color,
            isWhite,
          };
        }

        // solar-gold: drifting golden starlight dust & 4-point solar sparkles
        return {
          x,
          y: randomY ? y : -12,
          vx: (Math.random() - 0.35) * 0.4,
          vy: compact ? 0.35 + Math.random() * 0.7 : 0.45 + Math.random() * 0.85,
          size: compact ? 1.6 + Math.random() * 2.4 : 1.8 + Math.random() * 3.0,
          len: 0,
          alpha: 0.4 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          phaseSpeed: 0.04 + Math.random() * 0.05,
          rot: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.025,
          color,
          isWhite,
        };
      };

      const spawnLightningBolt = (startX?: number) => {
        const sx = startX ?? width * (0.14 + Math.random() * 0.72);
        const segments: LightningBolt['segments'] = [];
        let cx = sx;
        let cy = 0;
        const targetY = height * (compact ? 0.88 : 0.52 + Math.random() * 0.32);
        const steps = compact ? 7 : 11;
        const stepY = targetY / steps;

        for (let i = 0; i < steps; i++) {
          const nx = cx + (Math.random() - 0.5) * (compact ? 26 : 58);
          const ny = cy + stepY * (0.75 + Math.random() * 0.5);
          segments.push({ x1: cx, y1: cy, x2: nx, y2: ny, width: Math.max(1.2, 2.8 - i * 0.16) });
          // Occasional side branch
          if (i >= 2 && i <= steps - 3 && Math.random() < 0.42) {
            const bx = nx + (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 38);
            const by = ny + stepY * (0.9 + Math.random() * 0.6);
            segments.push({ x1: nx, y1: ny, x2: bx, y2: by, width: 1.1 });
          }
          cx = nx;
          cy = ny;
        }
        bolts.push({
          segments,
          alpha: 1.0,
          flashAlpha: compact ? 0.14 : 0.16,
        });
        if (bolts.length > 2) bolts.shift();
      };

      const spawnMeteor = () => {
        const fromLeft = Math.random() < 0.65;
        const speed = compact ? 6 + Math.random() * 4 : 9 + Math.random() * 6;
        meteors.push({
          x: fromLeft ? Math.random() * width * 0.7 : width * (0.3 + Math.random() * 0.7),
          y: Math.random() * height * 0.35,
          vx: (fromLeft ? 1 : -1) * speed,
          vy: speed * (0.45 + Math.random() * 0.35),
          len: compact ? 36 + Math.random() * 26 : 65 + Math.random() * 55,
          alpha: 0.95,
          color: Math.random() < 0.5 ? '#ffffff' : '#e879f9',
        });
        if (meteors.length > 3) meteors.shift();
      };

      const rebuildParticles = () => {
        const isMobile = width < 768;
        const style = styleRef.current;
        let count = compact ? 22 : isMobile ? 28 : 48;
        if (style === 'celestial-blue') {
          count = compact ? 30 : isMobile ? 38 : 68;
        } else if (style === 'inferno-red') {
          count = compact ? 24 : isMobile ? 30 : 52;
        }
        if (prefersReducedMotion) count = Math.min(16, count);
        particles = Array.from({ length: count }, () => createParticle(style, true));
        bolts = [];
        meteors = [];
      };

      const resize = () => {
        const parent = canvas.parentElement;
        width = compact && parent ? parent.clientWidth : window.innerWidth;
        height = compact && parent ? parent.clientHeight : window.innerHeight;
        if (width <= 0 || height <= 0) return;
        const isMobile = window.innerWidth < 768;
        dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        rebuildParticles();
      };

      resize();

      const getCoords = (clientX: number, clientY: number) => {
        if (!compact) return { x: clientX, y: clientY, inside: true };
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        return { x, y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
      };

      let pointerRafPending = false;
      let pendingClientX = 0;
      let pendingClientY = 0;

      const onPointerMove = (e: PointerEvent) => {
        if (quizActiveRef.current || pausedRef.current) return;
        pendingClientX = e.clientX;
        pendingClientY = e.clientY;
        if (pointerRafPending) return;
        pointerRafPending = true;
        window.requestAnimationFrame(() => {
          pointerRafPending = false;
          const c = getCoords(pendingClientX, pendingClientY);
          if (!c.inside) {
            pointer.active = false;
            return;
          }
          pointer.x = c.x;
          pointer.y = c.y;
          pointer.active = true;
        });
      };

      const onPointerLeave = () => {
        pointer.active = false;
      };

      const onPointerDown = (e: PointerEvent) => {
        if (quizActiveRef.current || pausedRef.current || prefersReducedMotion) return;
        const c = getCoords(e.clientX, e.clientY);
        if (!c.inside) return;

        const style = styleRef.current;
        const pal = getPalette(style);

        // Tap on rain theme can summon a crisp lightning strike!
        if (style === 'celestial-blue' && !compact && Math.random() < 0.55) {
          spawnLightningBolt(c.x);
        }

        ripples.push({
          x: c.x,
          y: c.y,
          r: 4,
          maxR: compact ? 42 : 76,
          alpha: 0.72,
          color: pal.ripple,
        });
        if (ripples.length > 3) ripples.shift();

        const burstCount = compact ? 5 : 8;
        for (let i = 0; i < burstCount; i++) {
          const ang = (Math.PI * 2 * i) / burstCount + Math.random() * 0.4;
          const spd = (compact ? 1.4 : 2.2) + Math.random() * 2.2;
          bursts.push({
            x: c.x,
            y: c.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd + (style === 'inferno-red' ? -1.4 : 0),
            size: 1.5 + Math.random() * 2.0,
            alpha: 0.9,
            color: Math.random() < 0.45 ? '#ffffff' : pick(pal.colors),
          });
        }
        if (bursts.length > 24) bursts.splice(0, bursts.length - 24);
      };

      window.addEventListener('resize', resize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave, { passive: true });

      const render = (now: number) => {
        rafId = window.requestAnimationFrame(render);
        if (document.hidden || pausedRef.current || width <= 0 || height <= 0) return;

        // Smooth lightweight frame pacing (50fps normal, 20fps in quiz mode, 12fps reduced motion)
        const minDelta = prefersReducedMotion ? 85 : quizActiveRef.current ? 50 : 20;
        if (now - lastTime < minDelta) return;
        const dt = Math.min(2.0, (now - lastTime) / 16.67 || 1);
        lastTime = now;

        const style = styleRef.current;
        const isLight = quizActiveRef.current;

        ctx.clearRect(0, 0, width, height);

        // 1. Atmospheric special events: Lightning for Celestial Blue, Meteors for Abyss Violet
        if (style === 'celestial-blue' && !isLight && !prefersReducedMotion) {
          if (now >= nextLightningAt) {
            spawnLightningBolt();
            nextLightningAt = now + (compact ? 2600 : 3200) + Math.random() * 4200;
          }
          for (let i = bolts.length - 1; i >= 0; i--) {
            const b = bolts[i];
            if (b.flashAlpha > 0.01) {
              ctx.fillStyle = `rgba(186, 230, 253, ${b.flashAlpha.toFixed(3)})`;
              ctx.fillRect(0, 0, width, height);
            }
            // Outer cyan glow stroke
            ctx.lineCap = 'round';
            ctx.strokeStyle = `rgba(56, 189, 248, ${(b.alpha * 0.55).toFixed(3)})`;
            for (const s of b.segments) {
              ctx.lineWidth = s.width * 3.1;
              ctx.beginPath();
              ctx.moveTo(s.x1, s.y1);
              ctx.lineTo(s.x2, s.y2);
              ctx.stroke();
            }
            // Crisp pure-white lightning core
            ctx.strokeStyle = `rgba(255, 255, 255, ${b.alpha.toFixed(3)})`;
            for (const s of b.segments) {
              ctx.lineWidth = s.width;
              ctx.beginPath();
              ctx.moveTo(s.x1, s.y1);
              ctx.lineTo(s.x2, s.y2);
              ctx.stroke();
            }
            b.alpha -= 0.065 * dt;
            b.flashAlpha *= 0.82;
            if (b.alpha <= 0) bolts.splice(i, 1);
          }
        }

        if (style === 'abyss-violet' && !isLight && !prefersReducedMotion) {
          if (now >= nextMeteorAt) {
            spawnMeteor();
            nextMeteorAt = now + (compact ? 1800 : 2200) + Math.random() * 2800;
          }
          for (let i = meteors.length - 1; i >= 0; i--) {
            const m = meteors[i];
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.alpha -= 0.02 * dt;
            if (m.alpha <= 0 || m.x < -120 || m.x > width + 120 || m.y > height + 120) {
              meteors.splice(i, 1);
              continue;
            }
            const mag = Math.hypot(m.vx, m.vy) || 1;
            const tx = m.x - (m.vx / mag) * m.len;
            const ty = m.y - (m.vy / mag) * m.len;
            ctx.lineCap = 'round';
            ctx.strokeStyle = m.color;
            ctx.globalAlpha = m.alpha * 0.85;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = m.alpha;
            ctx.beginPath();
            ctx.arc(m.x, m.y, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // 2. Main elemental particles
        const count = isLight ? Math.min(16, particles.length) : particles.length;
        const interactR = compact ? 65 : 115;
        const interactRSq = interactR * interactR;

        for (let i = 0; i < count; i++) {
          const p = particles[i];
          p.phase += p.phaseSpeed * dt;
          p.rot += p.rotSpeed * dt;

          // Subtle cursor push (lightweight)
          let pxPush = 0;
          let pyPush = 0;
          if (pointer.active && !isLight) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq > 4 && dSq < interactRSq) {
              const d = Math.sqrt(dSq);
              const f = (1 - d / interactR) * 1.4;
              pxPush = (dx / d) * f;
              pyPush = (dy / d) * f;
            }
          }

          if (style === 'celestial-blue') {
            p.x += (p.vx + pxPush * 0.6) * dt;
            p.y += p.vy * dt;
            if (p.y > height + 24 || p.x < -24) {
              p.y = -20 - Math.random() * 30;
              p.x = Math.random() * (width + 120);
            }
            ctx.globalAlpha = p.alpha;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = p.size;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + p.vx * 1.5, p.y + p.len);
            ctx.stroke();
          } else if (style === 'inferno-red') {
            const flutter = Math.sin(p.phase) * 0.65;
            p.x += (p.vx + flutter + pxPush) * dt;
            p.y += (p.vy + pyPush * 0.5) * dt;
            if (p.y < -18) {
              p.y = height + 12;
              p.x = Math.random() * width;
            }
            if (p.x < -16) p.x = width + 16;
            else if (p.x > width + 16) p.x = -16;

            const flicker = 0.62 + 0.38 * Math.sin(p.phase * 2.2);
            // Soft outer fire glow
            ctx.globalAlpha = p.alpha * flicker * 0.28;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 2.3, 0, Math.PI * 2);
            ctx.fill();
            // Hot rising ember spark streak
            ctx.globalAlpha = p.alpha * flicker;
            ctx.fillStyle = p.isWhite ? '#ffffff' : p.color;
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, p.size * 0.68, p.size * 1.35, -0.15, 0, Math.PI * 2);
            ctx.fill();
            // White-hot center core
            ctx.globalAlpha = p.alpha * flicker * 0.85;
            ctx.fillStyle = '#fffbeb';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.38, 0, Math.PI * 2);
            ctx.fill();
          } else if (style === 'frost-cyan') {
            p.x += (p.vx + Math.sin(p.phase) * 0.45 + pxPush) * dt;
            p.y += (p.vy + pyPush * 0.4) * dt;
            if (p.y > height + 16) {
              p.y = -14;
              p.x = Math.random() * width;
            }
            if (p.x < -16) p.x = width + 16;
            else if (p.x > width + 16) p.x = -16;

            ctx.globalAlpha = p.alpha;
            if (p.size > 3.1 && !isLight) {
              // Crisp 6-branch snowflake crystal
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.rot);
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 1;
              const r = p.size * 1.35;
              ctx.beginPath();
              for (let k = 0; k < 3; k++) {
                const a = (k * Math.PI) / 3;
                const cx = Math.cos(a) * r;
                const cy = Math.sin(a) * r;
                ctx.moveTo(-cx, -cy);
                ctx.lineTo(cx, cy);
              }
              ctx.stroke();
              ctx.restore();
            } else {
              // Soft falling snow dot
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (style === 'sakura-phantom') {
            p.x += (p.vx + Math.sin(p.phase) * 0.7 + pxPush) * dt;
            p.y += (p.vy + pyPush * 0.4) * dt;
            if (p.y > height + 18) {
              p.y = -14;
              p.x = Math.random() * width;
            }
            if (p.x > width + 18) p.x = -18;

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.scale(1, 0.58 + 0.42 * Math.abs(Math.cos(p.phase)));
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (style === 'emerald-venom') {
            p.x += (p.vx + Math.sin(p.phase) * 0.55 + pxPush) * dt;
            p.y += (p.vy + Math.cos(p.phase * 0.8) * 0.35 + pyPush) * dt;
            if (p.y < -16) p.y = height + 14;
            else if (p.y > height + 16) p.y = -14;
            if (p.x < -16) p.x = width + 14;
            else if (p.x > width + 16) p.x = -14;

            const pulse = 0.45 + 0.55 * Math.sin(p.phase * 1.8);
            ctx.globalAlpha = p.alpha * pulse * 0.3;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = p.alpha * (0.55 + pulse * 0.45);
            ctx.fillStyle = p.isWhite ? '#ffffff' : p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          } else if (style === 'abyss-violet') {
            p.x += (p.vx + pxPush * 0.3) * dt;
            p.y += (p.vy + pyPush * 0.3) * dt;
            if (p.x < -10) p.x = width + 10;
            else if (p.x > width + 10) p.x = -10;
            if (p.y < -10) p.y = height + 10;
            else if (p.y > height + 10) p.y = -10;

            const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(p.phase));
            ctx.globalAlpha = p.alpha * twinkle;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            if (p.size > 2.2) {
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p.x - p.size * 2.1, p.y);
              ctx.lineTo(p.x + p.size * 2.1, p.y);
              ctx.moveTo(p.x, p.y - p.size * 2.1);
              ctx.lineTo(p.x, p.y + p.size * 2.1);
              ctx.stroke();
            }
          } else if (style === 'obsidian-black') {
            // Rising eclipse shadow-monarch particles with crisp silver rim
            const flutter = Math.sin(p.phase) * 0.55;
            p.x += (p.vx + flutter + pxPush) * dt;
            p.y += (p.vy + pyPush * 0.45) * dt;
            if (p.y < -18) {
              p.y = height + 12;
              p.x = Math.random() * width;
            }
            if (p.x < -16) p.x = width + 16;
            else if (p.x > width + 16) p.x = -16;

            const pulse = 0.5 + 0.5 * Math.sin(p.phase * 2.0);
            ctx.globalAlpha = p.alpha * (0.45 + pulse * 0.45);
            ctx.fillStyle = '#050507';
            ctx.strokeStyle = p.isWhite ? '#f4f4f5' : '#a1a1aa';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 1.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            // solar-gold / divine-white / titanium-ash: shimmering 4-point stars & metallic dust
            p.x += (p.vx + Math.sin(p.phase) * 0.3 + pxPush) * dt;
            p.y += (p.vy + pyPush * 0.4) * dt;
            if (p.y > height + 16) {
              p.y = -12;
              p.x = Math.random() * width;
            }
            if (p.x < -16) p.x = width + 14;
            else if (p.x > width + 16) p.x = -14;

            const gleam = 0.55 + 0.45 * Math.sin(p.phase * 2.0);
            ctx.globalAlpha = p.alpha * gleam;
            ctx.fillStyle = p.color;
            if (p.size > 2.4) {
              const r = p.size * 1.9;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y - r);
              ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
              ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r);
              ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
              ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r);
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // 3. Click / tap interactive ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += (compact ? 2.8 : 4.2) * dt;
          rp.alpha -= 0.025 * dt;
          if (rp.alpha <= 0 || rp.r >= rp.maxR) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = rp.alpha;
          ctx.strokeStyle = rp.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 4. Tap spark bursts
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vx *= 0.94;
          b.vy *= 0.94;
          b.alpha -= 0.03 * dt;
          if (b.alpha <= 0) {
            bursts.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = b.alpha;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
      };

      rafId = window.requestAnimationFrame(render);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerleave', onPointerLeave);
      };
    }, [compact, godStyle]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
      />
    );
  }
);
GodInteractiveBackdrop.displayName = 'GodInteractiveBackdrop';
