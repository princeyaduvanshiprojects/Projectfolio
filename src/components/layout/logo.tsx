import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "md" | "lg";
}

export function Logo({ className, size = "md" }: LogoProps) {
  const isLg = size === "lg";

  return (
    <Link
      href="/"
      aria-label="ProjectFolio — Build. Showcase. Get Discovered."
      className={cn(
        "group inline-flex shrink-0 items-center hover:opacity-95 transition-opacity",
        isLg ? "gap-3" : "gap-1.5 sm:gap-2 min-w-0",
        className
      )}
    >
      {/* Uploaded glowing P-arrow mark cropped cleanly from the source logo asset */}
      <span
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg bg-[#0a0e19] ring-1 ring-border-main/40 dark:ring-transparent",
          isLg
            ? "h-[52px] w-[52px]"
            : "h-[28px] w-[28px] min-[360px]:h-[32px] min-[360px]:w-[32px] sm:h-[38px] sm:w-[38px]"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/aistudio/181452_c9289316.png"
          alt="ProjectFolio logo mark"
          className="pointer-events-none absolute left-[-56%] top-[-94.4%] h-[302.4%] w-[537.6%] max-w-none select-none"
        />
      </span>

      {/* Vertical gradient divider matching the brand lockup */}
      <span
        aria-hidden="true"
        className={cn(
          "shrink-0 rounded-full bg-gradient-to-b from-[#0284c7] to-[#0d9488] dark:from-[#25b8fb] dark:to-[#06fde0]",
          isLg
            ? "h-12 w-[2px]"
            : "h-6 w-[1.5px] min-[360px]:h-7 sm:h-9"
        )}
      />

      {/* Pixel-aligned wordmark + tagline lockup (exact matching left & right edges) */}
      <svg
        viewBox="0 0 156 42"
        role="img"
        aria-label="ProjectFolio — Build. Showcase. Get Discovered."
        className={cn(
          "shrink-0 overflow-visible font-sans",
          isLg
            ? "h-[52px] w-[193px]"
            : "h-[28px] w-[105px] min-[360px]:h-[31px] min-[360px]:w-[116px] sm:h-[40px] sm:w-[150px]"
        )}
      >
        <text
          x="0"
          y="22"
          fontSize="26"
          fontWeight="700"
          textLength="156"
          lengthAdjust="spacing"
          className="fill-text-main"
        >
          Project
          <tspan className="fill-[#0d9488] dark:fill-[#06fde0] dark:drop-shadow-[0_0_8px_rgba(6,253,224,0.35)]">
            Folio
          </tspan>
        </text>
        <text
          x="0"
          y="38.5"
          fontSize="10"
          fontWeight="500"
          textLength="156"
          lengthAdjust="spacing"
          className="fill-text-muted dark:fill-slate-200"
        >
          Build.{" "}
          <tspan className="fill-[#0284c7] dark:fill-[#25b8fb]" fontWeight="600">
            Showcase
          </tspan>
          . Get Discovered.
        </text>
      </svg>
    </Link>
  );
}
