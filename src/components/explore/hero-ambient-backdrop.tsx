"use client";

import * as React from "react";
import {
  Bot,
  BrainCircuit,
  CircuitBoard,
  Cpu,
  Globe,
  Smartphone,
  Terminal,
  Wifi,
} from "lucide-react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  baseAlpha: number;
  phase: number;
  hue: "emerald" | "teal" | "cyan" | "white";
  isHub: boolean;
}

interface EnergyTrail {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  p3: [number, number];
  color: "emerald" | "cyan" | "teal";
  pulses: Array<{ offset: number; speed: number; tail: number }>;
}

// Analytical cubic bezier point evaluation (normalized 0..1 coordinates)
function cubicBezier(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

// 4 sweeping bezier energy paths that frame the hero copy without crossing heavily through the text
const ENERGY_TRAILS: EnergyTrail[] = [
  {
    // Lower-left to upper-left sweeping arc
    p0: [-0.04, 0.82],
    p1: [0.16, 0.62],
    p2: [0.06, 0.16],
    p3: [0.36, -0.04],
    color: "teal",
    pulses: [
      { offset: 0.08, speed: 0.048, tail: 0.14 },
      { offset: 0.6, speed: 0.048, tail: 0.11 },
    ],
  },
  {
    // Upper-right to lower-right sweeping arc
    p0: [0.64, -0.04],
    p1: [0.94, 0.18],
    p2: [0.84, 0.62],
    p3: [1.04, 0.84],
    color: "cyan",
    pulses: [
      { offset: 0.25, speed: 0.044, tail: 0.14 },
      { offset: 0.78, speed: 0.044, tail: 0.1 },
    ],
  },
  {
    // Wide subtle horizon orbit passing gently below the search bar
    p0: [-0.06, 0.62],
    p1: [0.28, 0.94],
    p2: [0.72, 0.94],
    p3: [1.06, 0.6],
    color: "emerald",
    pulses: [
      { offset: 0.15, speed: 0.036, tail: 0.12 },
      { offset: 0.68, speed: 0.036, tail: 0.09 },
    ],
  },
  {
    // Upper canopy energy ribbon linking both sides
    p0: [-0.04, 0.18],
    p1: [0.28, -0.06],
    p2: [0.72, -0.06],
    p3: [1.04, 0.2],
    color: "cyan",
    pulses: [{ offset: 0.42, speed: 0.032, tail: 0.12 }],
  },
];

function getPalette(isDark: boolean) {
  if (isDark) {
    return {
      emerald: [37, 99, 235] as const, // royal blue
      teal: [14, 165, 233] as const, // sky blue
      cyan: [56, 189, 248] as const, // bright ice-blue
      white: [226, 240, 255] as const,
      lineBaseAlpha: 0.2,
      lineCursorAlpha: 0.45,
      trailBaseAlpha: 0.17,
      pulseGlowAlpha: 0.9,
      nodeBoost: 1,
    };
  }
  return {
    emerald: [29, 78, 216] as const, // cobalt blue
    teal: [2, 132, 199] as const, // sky-600
    cyan: [14, 165, 233] as const, // sky-500
    white: [15, 23, 42] as const,
    lineBaseAlpha: 0.13,
    lineCursorAlpha: 0.3,
    trailBaseAlpha: 0.12,
    pulseGlowAlpha: 0.65,
    nodeBoost: 0.72,
  };
}

function rgba(rgb: readonly [number, number, number], a: number) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${a.toFixed(3)})`;
}

export function HeroAmbientBackdrop() {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!wrapper || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasHover = window.matchMedia("(hover: hover)").matches;

    let width = wrapper.clientWidth || window.innerWidth;
    let height = wrapper.clientHeight || 780;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let isDark = document.documentElement.classList.contains("dark");
    let isVisible = true;
    let isTabActive = !document.hidden;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    // Smooth interpolated pointer coordinates (-9999 when inactive)
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };

    let particles: Particle[] = [];

    function createParticles(w: number, h: number): Particle[] {
      // Scale particle density smoothly by viewport area
      const targetCount = w < 640 ? 52 : w < 1024 ? 88 : Math.min(138, Math.round((w * h) / 8600));
      const list: Particle[] = [];

      for (let i = 0; i < targetCount; i++) {
        // Gentle bias placing slightly more hubs in the flanks to frame the center headline
        let x = Math.random() * w;
        const y = Math.random() * h;
        const centerDist = Math.abs(x - w * 0.5) / (w * 0.5);
        if (centerDist < 0.28 && Math.random() < 0.45) {
          x = Math.random() < 0.5 ? Math.random() * w * 0.34 : w * 0.66 + Math.random() * w * 0.34;
        }

        const depth = 0.35 + Math.random() * 0.65;
        const isHub = Math.random() < 0.14;
        const roll = Math.random();
        const hue: Particle["hue"] =
          roll < 0.36 ? "teal" : roll < 0.68 ? "cyan" : roll < 0.9 ? "emerald" : "white";

        const speedScale = 0.1 + depth * 0.18;
        const angle = Math.random() * Math.PI * 2;

        list.push({
          x,
          y,
          vx: Math.cos(angle) * speedScale,
          vy: Math.sin(angle) * speedScale,
          radius: isHub ? 2.1 + depth * 1.4 : 0.9 + depth * 1.35,
          depth,
          baseAlpha: (isHub ? 0.68 : 0.28) + depth * 0.28,
          phase: Math.random() * Math.PI * 2,
          hue,
          isHub,
        });
      }
      return list;
    }

    function resize() {
      if (!wrapper || !canvas || !ctx) return;
      width = wrapper.clientWidth || window.innerWidth;
      height = wrapper.clientHeight || 780;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    }

    function drawTrails(t: number, pal: ReturnType<typeof getPalette>) {
      if (!ctx) return;

      for (const trail of ENERGY_TRAILS) {
        const p0: [number, number] = [trail.p0[0] * width, trail.p0[1] * height];
        const p1: [number, number] = [trail.p1[0] * width, trail.p1[1] * height];
        const p2: [number, number] = [trail.p2[0] * width, trail.p2[1] * height];
        const p3: [number, number] = [trail.p3[0] * width, trail.p3[1] * height];
        const rgb = pal[trail.color];

        // Faint continuous guide curve
        const lineGrad = ctx.createLinearGradient(p0[0], p0[1], p3[0], p3[1]);
        lineGrad.addColorStop(0, rgba(rgb, 0));
        lineGrad.addColorStop(0.25, rgba(rgb, pal.trailBaseAlpha * 0.8));
        lineGrad.addColorStop(0.5, rgba(rgb, pal.trailBaseAlpha * 1.2));
        lineGrad.addColorStop(0.75, rgba(rgb, pal.trailBaseAlpha * 0.8));
        lineGrad.addColorStop(1, rgba(rgb, 0));

        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        // Luminous traveling pulses along the bezier curve
        if (prefersReduced) continue;

        for (const pulse of trail.pulses) {
          const headT = (t * pulse.speed + pulse.offset) % 1;
          const tailStartT = Math.max(0, headT - pulse.tail);
          const steps = 16;

          for (let s = 0; s < steps; s++) {
            const st0 = tailStartT + ((headT - tailStartT) * s) / steps;
            const st1 = tailStartT + ((headT - tailStartT) * (s + 1)) / steps;
            const a = cubicBezier(p0, p1, p2, p3, st0);
            const b = cubicBezier(p0, p1, p2, p3, st1);
            const progress = (s + 1) / steps;
            // Fade softly near trail start/end so pulses emerge & vanish seamlessly
            const edgeFade = Math.sin(headT * Math.PI);
            const alpha = progress * progress * pal.pulseGlowAlpha * edgeFade * 0.72;

            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.strokeStyle = rgba(rgb, alpha);
            ctx.lineWidth = 1.1 + progress * 1.9;
            ctx.lineCap = "round";
            ctx.stroke();
          }

          // Crisp luminous photon head dot
          const head = cubicBezier(p0, p1, p2, p3, headT);
          const edgeFade = Math.sin(headT * Math.PI);
          if (edgeFade > 0.05) {
            const glow = ctx.createRadialGradient(head[0], head[1], 0, head[0], head[1], 11);
            glow.addColorStop(0, rgba(pal.white, 0.9 * edgeFade));
            glow.addColorStop(0.3, rgba(rgb, 0.65 * edgeFade));
            glow.addColorStop(1, rgba(rgb, 0));
            ctx.beginPath();
            ctx.arc(head[0], head[1], 11, 0, Math.PI * 2);
            ctx.fillStyle = glow;
            ctx.fill();
          }
        }
      }
    }

    function renderFrame(dt: number) {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const pal = getPalette(isDark);

      // Smoothly ease cursor position for fluid parallax & synaptic highlight
      if (pointer.active) {
        pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 8);
        pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 8);
      }

      // 1. Flowing bezier energy trails behind nodes
      drawTrails(elapsed, pal);

      // 2. Update organic particle drift
      const linkDist = width < 640 ? 102 : 138;
      const linkDistSq = linkDist * linkDist;
      const cursorRadius = 190;
      const cursorRadiusSq = cursorRadius * cursorRadius;

      if (!prefersReduced) {
        const dtScale = dt * 60;
        for (const p of particles) {
          // Subtle calm flow-field sway keeps motion looking organic, never chaotic
          const swayX = Math.sin(elapsed * 0.35 + p.phase) * 0.06 * p.depth;
          const swayY = Math.cos(elapsed * 0.3 + p.phase * 1.15) * 0.05 * p.depth;
          p.x += (p.vx + swayX) * dtScale;
          p.y += (p.vy + swayY) * dtScale;

          // Gentle soft repulsion aura around cursor so network feels alive
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 1 && distSq < 11000) {
              const dist = Math.sqrt(distSq);
              const push = ((105 - dist) / 105) * 0.28 * p.depth;
              p.x += (dx / dist) * push * dtScale;
              p.y += (dy / dist) * push * dtScale;
            }
          }

          // Wrap smoothly around padded bounds
          const pad = 24;
          if (p.x < -pad) p.x = width + pad;
          if (p.x > width + pad) p.x = -pad;
          if (p.y < -pad) p.y = height + pad;
          if (p.y > height + pad) p.y = -pad;
        }
      }

      // 3. Dynamic neural connection lines between nearby particles
      ctx.lineWidth = 0.85;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        const aNearCursor =
          pointer.active &&
          (a.x - pointer.x) ** 2 + (a.y - pointer.y) ** 2 < cursorRadiusSq;

        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > linkDistSq) continue;

          const ratio = 1 - Math.sqrt(distSq) / linkDist;
          const depthFactor = (a.depth + b.depth) * 0.5;

          // Reduce density gently directly behind the centered hero headline for crisp readability
          const midX = (a.x + b.x) * 0.5;
          const midY = (a.y + b.y) * 0.5;
          const behindText =
            Math.abs(midX - width * 0.5) < Math.min(340, width * 0.28) &&
            midY > height * 0.08 &&
            midY < height * 0.36;
          const readabilityAtten = behindText ? 0.38 : 1;

          let alpha = ratio * ratio * pal.lineBaseAlpha * depthFactor * readabilityAtten;
          let color: readonly [number, number, number] =
            a.hue === "emerald" || b.hue === "emerald" ? pal.emerald : pal.teal;

          if (aNearCursor) {
            const bCursorDistSq = (b.x - pointer.x) ** 2 + (b.y - pointer.y) ** 2;
            if (bCursorDistSq < cursorRadiusSq) {
              alpha += ratio * (pal.lineCursorAlpha - pal.lineBaseAlpha) * 0.7;
              color = pal.cyan;
            }
          }

          if (alpha < 0.012) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = rgba(color, alpha);
          ctx.stroke();
        }
      }

      // 4. Delicate synaptic cursor connections when user moves mouse
      if (pointer.active && !prefersReduced) {
        for (const p of particles) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > cursorRadiusSq * 0.85) continue;
          const ratio = 1 - Math.sqrt(distSq) / (cursorRadius * 0.92);
          ctx.beginPath();
          ctx.moveTo(pointer.x, pointer.y);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = rgba(p.isHub ? pal.cyan : pal.teal, ratio * ratio * (isDark ? 0.34 : 0.22));
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }

      // 5. Render neural particles & glowing hub nodes
      for (const p of particles) {
        const twinkle = prefersReduced ? 1 : 0.78 + 0.22 * Math.sin(elapsed * 1.4 + p.phase);
        const alpha = p.baseAlpha * twinkle * pal.nodeBoost;
        const rgb = pal[p.hue];

        if (p.isHub) {
          const haloRadius = p.radius * 4.4;
          const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloRadius);
          halo.addColorStop(0, rgba(rgb, alpha * 0.55));
          halo.addColorStop(1, rgba(rgb, 0));
          ctx.beginPath();
          ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
          ctx.fillStyle = halo;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = rgba(rgb, alpha);
        ctx.fill();
      }
    }

    function loop(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;
      renderFrame(dt);
      if (isVisible && isTabActive && !prefersReduced) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    function startLoop() {
      if (rafId !== null || prefersReduced) return;
      if (isVisible && isTabActive) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(loop);
      }
    }

    function stopLoop() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function handleMove(e: PointerEvent) {
      if (!wrapper || prefersReduced || !hasHover) return;
      const rect = wrapper.getBoundingClientRect();
      const inside = e.clientY <= rect.bottom + 80;
      pointer.active = inside;
      if (inside) {
        pointer.tx = e.clientX - rect.left;
        pointer.ty = e.clientY - rect.top;
        if (pointer.x < -1000) {
          pointer.x = pointer.tx;
          pointer.y = pointer.ty;
        }
      }
      // Also update subtle 3D parallax CSS variables for glass tech tiles
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      wrapper.style.setProperty("--pf-px", nx.toFixed(3));
      wrapper.style.setProperty("--pf-py", ny.toFixed(3));
    }

    function handleLeave() {
      pointer.active = false;
    }

    function handleVisibility() {
      isTabActive = !document.hidden;
      if (isTabActive) startLoop();
      else stopLoop();
    }

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
      if (prefersReduced) renderFrame(0);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(wrapper);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReduced) renderFrame(0);
    });
    resizeObserver.observe(wrapper);

    resize();
    renderFrame(0);
    if (!prefersReduced) startLoop();

    if (hasHover && !prefersReduced) {
      window.addEventListener("pointermove", handleMove, { passive: true });
      document.addEventListener("pointerleave", handleLeave);
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      stopLoop();
      themeObserver.disconnect();
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[780px] overflow-hidden select-none"
      style={{
        WebkitMaskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.96) 62%, rgba(0,0,0,0) 100%)",
        maskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.96) 62%, rgba(0,0,0,0) 100%)",
      }}
    >
      {/* Layer 1: Atmospheric Sapphire & Sky-Blue Aurora Lighting */}
      <div className="pf-aurora absolute -left-[12%] -top-[20%] h-[580px] w-[580px] rounded-full bg-[#0284c7]/14 blur-[130px] dark:bg-[#2563eb]/18" />
      <div
        className="pf-aurora absolute -right-[10%] top-[2%] h-[560px] w-[560px] rounded-full bg-[#2563eb]/12 blur-[135px] dark:bg-[#0ea5e9]/16"
        style={{ animationDelay: "3.2s" }}
      />
      <div
        className="pf-aurora absolute left-[32%] -top-[14%] h-[420px] w-[540px] rounded-full bg-[#0284c7]/10 blur-[120px] dark:bg-[#38bdf8]/12"
        style={{ animationDelay: "5.5s" }}
      />
      <div className="absolute left-1/2 top-[34%] h-[280px] w-[680px] -translate-x-1/2 rounded-full bg-[#0284c7]/6 blur-[110px] dark:bg-[#1d4ed8]/12" />

      {/* Layer 2: Ultra-Faint Architectural Engineering Dot Grid */}
      <div
        className="absolute inset-0 opacity-[0.18] dark:opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(56, 189, 248, 0.48) 1px, transparent 1px)",
          backgroundSize: "34px 34px",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 72% at 50% 34%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 80%)",
          maskImage:
            "radial-gradient(ellipse 80% 72% at 50% 34%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 80%)",
        }}
      />

      {/* Layer 2.5: Sweeping Tilted Orbital Universe Rings (Pure Sapphire & Sky Blue) */}
      <svg
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pf-parallax-far absolute inset-0 h-full w-full opacity-75 dark:opacity-100"
      >
        <defs>
          <linearGradient id="pf-u-orbit-1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.06" />
            <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="pf-u-orbit-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.05" />
            <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="pf-u-orbit-3" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.03" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="pf-u-beam-1" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="pf-u-beam-2" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0" />
            <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
          </linearGradient>
          <filter id="pf-u-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Primary tilted orbital ring sweeping left-bottom to right-top */}
        <g transform="rotate(-17 720 315)">
          <ellipse
            cx="720"
            cy="315"
            rx="620"
            ry="188"
            stroke="url(#pf-u-orbit-1)"
            strokeWidth="1.25"
          />
          <ellipse
            cx="720"
            cy="315"
            rx="620"
            ry="188"
            stroke="url(#pf-u-beam-1)"
            strokeWidth="2.3"
            strokeLinecap="round"
            filter="url(#pf-u-glow)"
            className="pf-orbit-beam"
          />
        </g>

        {/* Secondary counter-tilted dashed telemetry orbit */}
        <g transform="rotate(14 720 345)">
          <ellipse
            cx="720"
            cy="345"
            rx="535"
            ry="232"
            stroke="url(#pf-u-orbit-2)"
            strokeWidth="1"
            strokeDasharray="6 10"
            opacity="0.72"
          />
          <ellipse
            cx="720"
            cy="345"
            rx="535"
            ry="232"
            stroke="url(#pf-u-beam-2)"
            strokeWidth="2"
            strokeLinecap="round"
            filter="url(#pf-u-glow)"
            className="pf-orbit-beam-slow"
          />
        </g>

        {/* Wide subtle outer horizon universe ring */}
        <g transform="rotate(-4 720 390)">
          <ellipse
            cx="720"
            cy="390"
            rx="735"
            ry="282"
            stroke="url(#pf-u-orbit-3)"
            strokeWidth="1"
          />
        </g>
      </svg>

      {/* Layer 3: Live Interactive Neural Network & Flowing Bezier Energy Trails Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Layer 4: Animated Tech Projects Universe — Left Flank */}
      <div className="pf-parallax-mid absolute inset-0">
        {/* Mini Floating 3D Website Browser Card */}
        <div className="pf-tile-float-a absolute left-[2.5%] top-[21%] hidden md:flex lg:left-[4.5%] lg:top-[18%] w-[108px] lg:w-[132px] flex-col gap-2 rounded-2xl p-2.5 pf-glass-tile opacity-92 dark:opacity-95">
          <div className="flex items-center justify-between border-b border-border-subtle/40 pb-1.5">
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]/85" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#60a5fa]/85" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563eb]/70" />
            </div>
            <Globe className="h-3 w-3 text-[#0284c7] dark:text-[#38bdf8]" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-3/4 rounded-full bg-[#38bdf8]/35" />
            <div className="h-1.5 w-full rounded-full bg-[#60a5fa]/22" />
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <div className="h-5 rounded-md border border-[#38bdf8]/25 bg-[#0ea5e9]/12" />
              <div className="h-5 rounded-md border border-[#60a5fa]/25 bg-[#2563eb]/14" />
            </div>
          </div>
          <span className="pt-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
            Websites
          </span>
        </div>

        {/* Floating Robotics Glass Node */}
        <div className="pf-tile-sat-a absolute left-[12.5%] top-[6.5%] hidden xl:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-85">
          <Bot className="h-5 w-5 text-[#0284c7] dark:text-[#38bdf8] dark:drop-shadow-[0_0_12px_rgba(56,189,248,0.75)]" />
          <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#0284c7] dark:text-[#7dd3fc]">
            Robots
          </span>
        </div>

        {/* Floating Electronics / Chip Glass Node */}
        <div
          className="pf-tile-sat-b absolute left-[8.5%] top-[49%] hidden lg:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-82"
          style={{ animationDelay: "1.4s" }}
        >
          <Cpu className="h-5 w-5 text-[#1d4ed8] dark:text-[#60a5fa] dark:drop-shadow-[0_0_12px_rgba(96,165,250,0.7)]" />
          <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#1d4ed8] dark:text-[#93c5fd]">
            Electronics
          </span>
        </div>

        {/* Distant Outer IoT Signal Node (wide screens) */}
        <div
          className="pf-tile-sat-a absolute left-[1.8%] top-[60%] hidden 2xl:flex h-11 w-11 items-center justify-center rounded-xl pf-glass-tile opacity-65"
          style={{ animationDelay: "2.3s" }}
        >
          <Wifi className="h-4 w-4 text-[#0284c7] dark:text-[#38bdf8]" />
        </div>
      </div>

      {/* Layer 4: Animated Tech Projects Universe — Right Flank */}
      <div className="pf-parallax-near absolute inset-0">
        {/* Mini Floating 3D Mobile App Card */}
        <div className="pf-tile-float-b absolute right-[2.5%] top-[20%] hidden md:flex lg:right-[5%] lg:top-[17%] w-[78px] lg:w-[92px] flex-col gap-1.5 rounded-[20px] p-2.5 pf-glass-tile opacity-92 dark:opacity-95">
          <div className="mx-auto h-1 w-7 rounded-full bg-[#38bdf8]/45" />
          <div className="flex flex-1 flex-col gap-1.5 rounded-xl border border-[#38bdf8]/25 bg-[#080c15]/30 p-1.5 dark:bg-[#080c15]/50">
            <div className="flex items-center justify-between">
              <Smartphone className="h-3.5 w-3.5 text-[#0284c7] dark:text-[#38bdf8]" />
              <span className="h-1.5 w-1.5 rounded-full bg-[#60a5fa]" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#38bdf8]/35" />
            <div className="h-1.5 w-2/3 rounded-full bg-[#60a5fa]/28" />
            <div className="mt-0.5 grid grid-cols-2 gap-1">
              <div className="h-4 rounded bg-[#0ea5e9]/20" />
              <div className="h-4 rounded bg-[#2563eb]/22" />
            </div>
          </div>
          <span className="text-center font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#0284c7] dark:text-[#38bdf8]">
            Apps
          </span>
        </div>

        {/* Floating AI / Neural Network Glass Node */}
        <div
          className="pf-tile-sat-b absolute right-[13%] top-[6.5%] hidden xl:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-85"
          style={{ animationDelay: "0.8s" }}
        >
          <BrainCircuit className="h-5 w-5 text-[#1d4ed8] dark:text-[#60a5fa] dark:drop-shadow-[0_0_12px_rgba(96,165,250,0.7)]" />
          <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#1d4ed8] dark:text-[#93c5fd]">
            AI / ML
          </span>
        </div>

        {/* Floating Hardware / CircuitBoard Glass Node */}
        <div
          className="pf-tile-sat-a absolute right-[9%] top-[49%] hidden lg:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-82"
          style={{ animationDelay: "2.1s" }}
        >
          <CircuitBoard className="h-5 w-5 text-[#0284c7] dark:text-[#38bdf8] dark:drop-shadow-[0_0_12px_rgba(56,189,248,0.68)]" />
          <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.12em] text-[#0284c7] dark:text-[#7dd3fc]">
            Hardware
          </span>
        </div>

        {/* Distant Outer Code / Terminal Node (wide screens) */}
        <div
          className="pf-tile-sat-b absolute right-[2%] top-[60%] hidden 2xl:flex h-11 w-11 items-center justify-center rounded-xl pf-glass-tile opacity-65"
          style={{ animationDelay: "1.7s" }}
        >
          <Terminal className="h-4 w-4 text-[#0284c7] dark:text-[#60a5fa]" />
        </div>
      </div>

      {/* Subtle center readability scrim (dark mode only) so glowing blue particles never reduce text contrast */}
      <div
        className="hidden dark:block absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 56% 42% at 50% 24%, rgba(6, 11, 22, 0.56) 0%, rgba(6, 11, 22, 0.24) 52%, rgba(6, 11, 22, 0) 100%)",
        }}
      />
    </div>
  );
}
