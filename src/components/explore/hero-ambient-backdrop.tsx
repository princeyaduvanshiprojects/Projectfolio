"use client";

import * as React from "react";
import { Cpu, Database, FlaskConical, GitBranch } from "lucide-react";

const STAR_NODES = [
  { top: "10%", left: "6%", size: "h-1 w-1", delay: "0s", color: "bg-[#2db9fa]/70" },
  { top: "16%", left: "19%", size: "h-1.5 w-1.5", delay: "1.1s", color: "bg-[#14d8c0]/80" },
  { top: "27%", left: "14%", size: "h-1 w-1", delay: "2.3s", color: "bg-white/60 dark:bg-[#93a4bc]/80" },
  { top: "38%", left: "5%", size: "h-1.5 w-1.5", delay: "0.6s", color: "bg-[#2db9fa]/65" },
  { top: "51%", left: "19%", size: "h-1 w-1", delay: "1.9s", color: "bg-[#14d8c0]/75" },
  { top: "63%", left: "9%", size: "h-1 w-1", delay: "2.8s", color: "bg-[#2db9fa]/70" },
  { top: "71%", left: "24%", size: "h-1.5 w-1.5", delay: "1.3s", color: "bg-[#14d8c0]/65" },
  { top: "12%", right: "8%", size: "h-1 w-1", delay: "0.5s", color: "bg-[#14d8c0]/75" },
  { top: "19%", right: "21%", size: "h-1.5 w-1.5", delay: "1.7s", color: "bg-[#2db9fa]/80" },
  { top: "31%", right: "14%", size: "h-1 w-1", delay: "2.6s", color: "bg-white/60 dark:bg-[#93a4bc]/80" },
  { top: "43%", right: "5%", size: "h-1.5 w-1.5", delay: "0.9s", color: "bg-[#14d8c0]/65" },
  { top: "55%", right: "19%", size: "h-1 w-1", delay: "2.1s", color: "bg-[#2db9fa]/75" },
  { top: "65%", right: "11%", size: "h-1 w-1", delay: "3.2s", color: "bg-[#14d8c0]/70" },
  { top: "72%", right: "26%", size: "h-1.5 w-1.5", delay: "1.4s", color: "bg-[#2db9fa]/65" },
  { top: "8%", left: "34%", size: "h-1 w-1", delay: "2.5s", color: "bg-[#2db9fa]/50" },
  { top: "11%", right: "33%", size: "h-1 w-1", delay: "1.2s", color: "bg-[#14d8c0]/50" },
  { top: "68%", left: "40%", size: "h-1 w-1", delay: "0.8s", color: "bg-[#14d8c0]/45" },
  { top: "66%", right: "39%", size: "h-1 w-1", delay: "2.9s", color: "bg-[#2db9fa]/45" },
];

export function HeroAmbientBackdrop() {
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasHover = window.matchMedia("(hover: hover)").matches;
    if (prefersReduced || !hasHover) return;

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;

    function handleMove(e: PointerEvent) {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => {
          if (el) {
            el.style.setProperty("--pf-px", targetX.toFixed(3));
            el.style.setProperty("--pf-py", targetY.toFixed(3));
          }
          rafId = null;
        });
      }
    }

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[760px] overflow-hidden select-none"
      style={{
        WebkitMaskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 58%, rgba(0,0,0,0) 100%)",
        maskImage:
          "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.95) 58%, rgba(0,0,0,0) 100%)",
      }}
    >
      {/* Subtle Breathing Cosmic Nebula Washes */}
      <div className="pf-aurora absolute -left-[12%] -top-[18%] h-[560px] w-[560px] rounded-full bg-[#0284c7]/12 blur-[120px] dark:bg-[#2db9fa]/14" />
      <div
        className="pf-aurora absolute -right-[10%] top-[4%] h-[540px] w-[540px] rounded-full bg-[#0d9488]/12 blur-[130px] dark:bg-[#14d8c0]/15"
        style={{ animationDelay: "3.5s" }}
      />
      <div className="absolute left-1/2 top-[28%] h-[280px] w-[620px] -translate-x-1/2 rounded-full bg-[#0284c7]/6 blur-[100px] dark:bg-[#14d8c0]/8" />

      {/* Tech Universe Constellation Graph + Orbital Rings */}
      <svg
        viewBox="0 0 1440 720"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pf-parallax-far absolute inset-0 h-full w-full opacity-80 dark:opacity-100"
      >
        <defs>
          <linearGradient id="pf-orbit-grad-1" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0.06" />
            <stop offset="45%" stopColor="#14d8c0" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#2db9fa" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="pf-orbit-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2db9fa" stopOpacity="0.05" />
            <stop offset="50%" stopColor="#2db9fa" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#14d8c0" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="pf-orbit-grad-3" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#14d8c0" stopOpacity="0.03" />
            <stop offset="50%" stopColor="#14d8c0" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#2db9fa" stopOpacity="0.03" />
          </linearGradient>
          <linearGradient id="pf-beam-glow-1" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#2db9fa" stopOpacity="0" />
            <stop offset="55%" stopColor="#14d8c0" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.88" />
          </linearGradient>
          <linearGradient id="pf-beam-glow-2" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#14d8c0" stopOpacity="0" />
            <stop offset="50%" stopColor="#2db9fa" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#14d8c0" stopOpacity="0.85" />
          </linearGradient>
          <filter id="pf-soft-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Left & Right subtle tech-network constellation lines connecting project nodes */}
        <g stroke="#14d8c0" strokeOpacity="0.16" strokeWidth="1" className="dark:opacity-100 opacity-50">
          <path d="M90 110 L215 78 L185 205 L90 110 Z" />
          <path d="M185 205 L145 365 L275 430 L185 205" />
          <path d="M90 275 L185 205" />
          <path d="M145 365 L65 440" />

          <path d="M1350 120 L1225 84 L1255 215 L1350 120 Z" />
          <path d="M1255 215 L1295 375 L1170 435 L1255 215" />
          <path d="M1360 290 L1255 215" />
          <path d="M1295 375 L1380 445" />
        </g>

        {/* Crisp circular tech network vertex dots */}
        <g fill="#2db9fa" fillOpacity="0.55">
          <circle cx="90" cy="110" r="2.5" />
          <circle cx="215" cy="78" r="3" />
          <circle cx="185" cy="205" r="3.5" fill="#14d8c0" />
          <circle cx="145" cy="365" r="2.5" />
          <circle cx="275" cy="430" r="2" fill="#14d8c0" />
          <circle cx="65" cy="440" r="2" />

          <circle cx="1350" cy="120" r="2.5" />
          <circle cx="1225" cy="84" r="3" />
          <circle cx="1255" cy="215" r="3.5" fill="#14d8c0" />
          <circle cx="1295" cy="375" r="2.5" />
          <circle cx="1170" cy="435" r="2" fill="#14d8c0" />
          <circle cx="1380" cy="445" r="2" />
        </g>

        {/* Primary tilted orbital ring sweeping across the universe */}
        <g transform="rotate(-17 720 310)">
          <ellipse
            cx="720"
            cy="310"
            rx="620"
            ry="188"
            stroke="url(#pf-orbit-grad-1)"
            strokeWidth="1.25"
          />
          <ellipse
            cx="720"
            cy="310"
            rx="620"
            ry="188"
            stroke="url(#pf-beam-glow-1)"
            strokeWidth="2.2"
            strokeLinecap="round"
            filter="url(#pf-soft-glow)"
            className="pf-orbit-beam"
          />
        </g>

        {/* Secondary counter-tilted dashed telemetry orbit */}
        <g transform="rotate(14 720 340)">
          <ellipse
            cx="720"
            cy="340"
            rx="535"
            ry="232"
            stroke="url(#pf-orbit-grad-2)"
            strokeWidth="1"
            strokeDasharray="6 10"
            opacity="0.72"
          />
          <ellipse
            cx="720"
            cy="340"
            rx="535"
            ry="232"
            stroke="url(#pf-beam-glow-2)"
            strokeWidth="1.9"
            strokeLinecap="round"
            filter="url(#pf-soft-glow)"
            className="pf-orbit-beam-slow"
          />
        </g>

        {/* Wide subtle outer horizon orbit */}
        <g transform="rotate(-4 720 385)">
          <ellipse
            cx="720"
            cy="385"
            rx="730"
            ry="280"
            stroke="url(#pf-orbit-grad-3)"
            strokeWidth="1"
          />
        </g>
      </svg>

      {/* Left Flank — 3D Glassmorphic Code, Hardware & Data Modules */}
      <div className="pf-parallax-mid absolute inset-0">
        {/* Primary Floating Code Badge </> */}
        <div className="pf-tile-float-a absolute left-[3%] top-[22%] hidden md:flex lg:left-[6%] lg:top-[19%] h-20 w-20 lg:h-[96px] lg:w-[96px] items-center justify-center rounded-[22px] pf-glass-tile opacity-90 dark:opacity-95">
          <span className="font-mono text-2xl lg:text-[32px] font-bold tracking-tight text-[#0d9488] dark:text-[#14d8c0] dark:drop-shadow-[0_0_16px_rgba(20,216,192,0.75)]">
            &lt;/&gt;
          </span>
        </div>

        {/* Small Upper-Left Hardware CPU Tile */}
        <div className="pf-tile-sat-a absolute left-[13%] top-[8%] hidden xl:flex h-12 w-12 items-center justify-center rounded-2xl pf-glass-tile opacity-80">
          <Cpu className="h-5 w-5 text-[#0284c7] dark:text-[#2db9fa] dark:drop-shadow-[0_0_10px_rgba(45,185,250,0.6)]" />
        </div>

        {/* Small Lower-Left Data / Systems Tile */}
        <div
          className="pf-tile-sat-b absolute left-[10%] top-[51%] hidden lg:flex h-12 w-12 items-center justify-center rounded-2xl pf-glass-tile opacity-75"
          style={{ animationDelay: "1.4s" }}
        >
          <Database className="h-5 w-5 text-[#0d9488] dark:text-[#14d8c0] dark:drop-shadow-[0_0_8px_rgba(20,216,192,0.5)]" />
        </div>
      </div>

      {/* Right Flank — 3D Glassmorphic Terminal, Open Source & Research Modules */}
      <div className="pf-parallax-near absolute inset-0">
        {/* Primary Floating Terminal Badge >_ */}
        <div className="pf-tile-float-b absolute right-[3%] top-[24%] hidden md:flex lg:right-[6.5%] lg:top-[21%] h-20 w-20 lg:h-[94px] lg:w-[94px] items-center justify-center rounded-[22px] pf-glass-tile opacity-90 dark:opacity-95">
          <span className="font-mono text-2xl lg:text-[32px] font-bold tracking-tight text-[#0284c7] dark:text-[#2db9fa] dark:drop-shadow-[0_0_16px_rgba(45,185,250,0.75)]">
            &gt;_
          </span>
        </div>

        {/* Small Upper-Right Collaboration / Git Tile */}
        <div
          className="pf-tile-sat-b absolute right-[13%] top-[8.5%] hidden xl:flex h-12 w-12 items-center justify-center rounded-2xl pf-glass-tile opacity-80"
          style={{ animationDelay: "0.8s" }}
        >
          <GitBranch className="h-5 w-5 text-[#0d9488] dark:text-[#14d8c0] dark:drop-shadow-[0_0_10px_rgba(20,216,192,0.55)]" />
        </div>

        {/* Small Lower-Right Research Lab Tile */}
        <div
          className="pf-tile-sat-a absolute right-[11%] top-[53%] hidden lg:flex h-12 w-12 items-center justify-center rounded-2xl pf-glass-tile opacity-75"
          style={{ animationDelay: "2.1s" }}
        >
          <FlaskConical className="h-5 w-5 text-[#0284c7] dark:text-[#2db9fa] dark:drop-shadow-[0_0_8px_rgba(45,185,250,0.5)]" />
        </div>
      </div>

      {/* Crisp Cosmic Starfield Dots (pure circular star nodes — no 4-point Gemini sparkles) */}
      {STAR_NODES.map((dot, idx) => (
        <span
          key={idx}
          className={`pf-sparkle absolute rounded-full ${dot.size} ${dot.color} dark:shadow-[0_0_8px_rgba(20,216,192,0.65)]`}
          style={{
            top: dot.top,
            left: dot.left,
            right: dot.right,
            animationDelay: dot.delay,
          }}
        />
      ))}
    </div>
  );
}
