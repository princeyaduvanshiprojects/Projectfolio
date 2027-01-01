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
    teal: [2, 132, 199] as const, // deep sky
    cyan: [14, 165, 233] as const, // crisp cyan-blue
    white: [30, 64, 175] as const,
    lineBaseAlpha: 0.14,
    lineCursorAlpha: 0.34,
    trailBaseAlpha: 0.14,
    pulseGlowAlpha: 0.72,
    nodeBoost: 0.85,
  };
}

export function HeroAmbientBackdrop() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let isDark = document.documentElement.classList.contains("dark");

    function createParticles(): Particle[] {
      const count = width < 640 ? 28 : width < 1024 ? 42 : 58;
      const hues: Particle["hue"][] = ["emerald", "teal", "cyan", "white"];
      return Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.2,
        radius: idx % 7 === 0 ? 2.6 : 1.1 + Math.random() * 1.4,
        depth: 0.4 + Math.random() * 0.9,
        baseAlpha: idx % 7 === 0 ? 0.65 : 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        hue: hues[idx % hues.length],
        isHub: idx % 7 === 0,
      }));
    }

    let particles = createParticles();

    function resize() {
      if (!container || !canvas) return;
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles();
    }

    resize();

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    function onPointerMove(e: PointerEvent) {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;

      if (!prefersReducedMotion && rect.width > 0 && rect.height > 0) {
        const nx = (pointerX / rect.width - 0.5) * 2;
        const ny = (pointerY / rect.height - 0.5) * 2;
        container.style.setProperty("--pf-px", nx.toFixed(3));
        container.style.setProperty("--pf-py", ny.toFixed(3));
      }
    }

    function onPointerLeave() {
      pointerX = -9999;
      pointerY = -9999;
      if (container) {
        container.style.setProperty("--pf-px", "0");
        container.style.setProperty("--pf-py", "0");
      }
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    const startTime = performance.now();

    function drawFrame(now: number) {
      const elapsed = (now - startTime) * 0.001;
      const palette = getPalette(isDark);
      ctx!.clearRect(0, 0, width, height);

      // Update particle positions
      if (!prefersReducedMotion) {
        for (const p of particles) {
          p.x += p.vx * p.depth;
          p.y += p.vy * p.depth;
          if (p.x < -20) p.x = width + 20;
          if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          if (p.y > height + 20) p.y = -20;
        }
      }

      // 1. Draw Bezier energy trails and moving pulses
      for (const trail of ENERGY_TRAILS) {
        const rgb = palette[trail.color];
        const p0: [number, number] = [trail.p0[0] * width, trail.p0[1] * height];
        const p1: [number, number] = [trail.p1[0] * width, trail.p1[1] * height];
        const p2: [number, number] = [trail.p2[0] * width, trail.p2[1] * height];
        const p3: [number, number] = [trail.p3[0] * width, trail.p3[1] * height];

        ctx!.beginPath();
        ctx!.moveTo(p0[0], p0[1]);
        ctx!.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
        ctx!.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${palette.trailBaseAlpha})`;
        ctx!.lineWidth = 1.25;
        ctx!.stroke();

        if (!prefersReducedMotion) {
          for (const pulse of trail.pulses) {
            const headT = (elapsed * pulse.speed + pulse.offset) % 1;
            const steps = 12;
            for (let s = 0; s < steps; s++) {
              const tA = Math.max(0, headT - (pulse.tail * (s + 1)) / steps);
              const tB = Math.max(0, headT - (pulse.tail * s) / steps);
              if (tB <= tA) continue;
              const [xA, yA] = cubicBezier(p0, p1, p2, p3, tA);
              const [xB, yB] = cubicBezier(p0, p1, p2, p3, tB);
              const fade = 1 - s / steps;
              ctx!.beginPath();
              ctx!.moveTo(xA, yA);
              ctx!.lineTo(xB, yB);
              ctx!.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(
                palette.pulseGlowAlpha * fade
              ).toFixed(3)})`;
              ctx!.lineWidth = 2.2 * fade + 0.6;
              ctx!.stroke();
            }
          }
        }
      }

      // 2. Constellation links between nearby particles
      const maxDist = width < 640 ? 96 : 135;
      const maxDistSq = maxDist * maxDist;

      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > maxDistSq) continue;

          const distFactor = 1 - Math.sqrt(distSq) / maxDist;
          let alpha = palette.lineBaseAlpha * distFactor;

          if (pointerX > 0 && pointerY > 0) {
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            const pd = Math.hypot(mx - pointerX, my - pointerY);
            if (pd < 180) {
              alpha += palette.lineCursorAlpha * (1 - pd / 180) * distFactor;
            }
          }

          const rgb = palette.cyan;
          ctx!.beginPath();
          ctx!.moveTo(a.x, a.y);
          ctx!.lineTo(b.x, b.y);
          ctx!.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
          ctx!.lineWidth = 0.85;
          ctx!.stroke();
        }
      }

      // 3. Draw constellation nodes & hub halos
      for (const p of particles) {
        const rgb = palette[p.hue];
        const twinkle = prefersReducedMotion
          ? 1
          : 0.72 + 0.28 * Math.sin(elapsed * 1.8 + p.phase);
        const alpha = p.baseAlpha * twinkle * palette.nodeBoost;

        if (p.isHub) {
          const grad = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 4.5);
          grad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
          ctx!.fillStyle = grad;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, p.radius * 4.5, 0, Math.PI * 2);
          ctx!.fill();
        }

        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
        ctx!.fill();
      }

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[560px] overflow-hidden select-none sm:h-[640px]"
    >
      {/* Ambient Aurora Radial Glow */}
      <div
        className="pf-aurora pf-parallax-far absolute -top-28 left-1/2 h-[440px] w-[920px] -translate-x-1/2 rounded-full blur-3xl opacity-75 dark:opacity-85"
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, rgba(45, 185, 250, 0.22) 0%, rgba(20, 216, 192, 0.14) 45%, transparent 76%)",
        }}
      />

      {/* Constellation & Energy Beam Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full opacity-95"
      />

      {/* Orbital Telemetry Rings SVG */}
      <svg
        viewBox="0 0 1440 620"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pf-parallax-mid absolute inset-0 h-full w-full opacity-60 dark:opacity-75"
      >
        <ellipse
          cx="720"
          cy="260"
          rx="620"
          ry="210"
          stroke="rgba(45, 185, 250, 0.22)"
          strokeWidth="1"
          strokeDasharray="6 10"
        />
        <ellipse
          cx="720"
          cy="260"
          rx="620"
          ry="210"
          stroke="rgba(56, 189, 248, 0.55)"
          strokeWidth="1.6"
          className="pf-orbit-beam"
        />
        <ellipse
          cx="720"
          cy="275"
          rx="470"
          ry="155"
          stroke="rgba(20, 216, 192, 0.18)"
          strokeWidth="1"
          strokeDasharray="4 10"
        />
        <ellipse
          cx="720"
          cy="275"
          rx="470"
          ry="155"
          stroke="rgba(20, 216, 192, 0.5)"
          strokeWidth="1.4"
          className="pf-orbit-beam-slow"
        />
      </svg>

      {/* Twinkle Sparkle Nodes */}
      <span className="pf-sparkle absolute left-[24%] top-[18%] h-1.5 w-1.5 rounded-full bg-accent-sky" />
      <span
        className="pf-sparkle absolute right-[23%] top-[21%] h-1.5 w-1.5 rounded-full bg-accent"
        style={{ animationDelay: "1.4s" }}
      />
      <span
        className="pf-sparkle absolute left-[34%] top-[56%] h-1 w-1 rounded-full bg-accent"
        style={{ animationDelay: "2.3s" }}
      />
      <span
        className="pf-sparkle absolute right-[32%] top-[54%] h-1 w-1 rounded-full bg-accent-sky"
        style={{ animationDelay: "0.9s" }}
      />

      {/* Floating Glass Tiles Framing Left & Right of Hero */}
      <div className="pf-parallax-near absolute inset-0">
        <div className="pf-tile-float-a absolute left-[2.5%] top-[21%] hidden md:flex lg:left-[4.5%] lg:top-[18%] w-[108px] lg:w-[132px] flex-col gap-2 rounded-2xl p-2.5 pf-glass-tile opacity-92 dark:opacity-95">
          <div className="flex items-center gap-1.5 text-accent-sky">
            <Globe className="h-4 w-4 shrink-0" />
            <span className="text-[11px] font-semibold tracking-tight text-text-main">Websites</span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-4/5 rounded-full bg-accent-sky/35" />
            <div className="h-1.5 w-3/5 rounded-full bg-accent/30" />
          </div>
        </div>

        <div className="pf-tile-sat-a absolute left-[12.5%] top-[6.5%] hidden xl:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-85">
          <BrainCircuit className="h-4 w-4 text-accent" />
          <span className="text-[10.5px] font-medium text-text-main">AI / ML</span>
        </div>

        <div className="pf-tile-sat-b absolute left-[8.5%] top-[49%] hidden lg:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-82">
          <CircuitBoard className="h-4 w-4 text-accent-sky" />
          <span className="text-[10.5px] font-medium text-text-main">Electronics</span>
        </div>

        <div className="pf-tile-sat-a absolute left-[1.8%] top-[60%] hidden 2xl:flex h-11 w-11 items-center justify-center rounded-xl pf-glass-tile opacity-65">
          <Terminal className="h-4 w-4 text-accent" />
        </div>

        <div className="pf-tile-float-b absolute right-[2.5%] top-[20%] hidden md:flex lg:right-[5%] lg:top-[17%] w-[78px] lg:w-[92px] flex-col gap-1.5 rounded-[20px] p-2.5 pf-glass-tile opacity-92 dark:opacity-95">
          <div className="flex items-center justify-between text-accent">
            <Smartphone className="h-4 w-4 shrink-0" />
            <Wifi className="h-3 w-3 text-accent-sky" />
          </div>
          <span className="text-[11px] font-semibold tracking-tight text-text-main">Apps</span>
          <div className="h-1.5 w-full rounded-full bg-accent/35" />
        </div>

        <div className="pf-tile-sat-b absolute right-[13%] top-[6.5%] hidden xl:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-85">
          <Bot className="h-4 w-4 text-accent-sky" />
          <span className="text-[10.5px] font-medium text-text-main">Robotics</span>
        </div>

        <div className="pf-tile-sat-a absolute right-[9%] top-[49%] hidden lg:flex flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2.5 pf-glass-tile opacity-82">
          <Cpu className="h-4 w-4 text-accent" />
          <span className="text-[10.5px] font-medium text-text-main">Hardware</span>
        </div>

        <div className="pf-tile-sat-b absolute right-[2%] top-[60%] hidden 2xl:flex h-11 w-11 items-center justify-center rounded-xl pf-glass-tile opacity-65">
          <Cpu className="h-4 w-4 text-accent-sky" />
        </div>
      </div>

      {/* Bottom Fade to Blend Seamlessly into Page Canvas */}
      <div
        className="absolute inset-x-0 bottom-0 h-28"
        style={{
          background: "linear-gradient(to bottom, transparent 0%, var(--bg-main) 100%)",
        }}
      />
    </div>
  );
}
