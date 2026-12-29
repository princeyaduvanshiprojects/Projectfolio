import * as React from "react";
import { cn, getInitials, sanitizeUrl } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const safeSrc = sanitizeUrl(src);
  const sizeClass = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl",
  }[size];

  if (safeSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={safeSrc}
        alt={name || "Student avatar"}
        className={cn(
          "rounded-full object-cover border border-border-main shrink-0 bg-bg-elevated",
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <div
      aria-label={name || "Student avatar"}
      className={cn(
        "rounded-full bg-accent/15 text-accent border border-accent/25 font-semibold flex items-center justify-center shrink-0 select-none",
        sizeClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  );
}
