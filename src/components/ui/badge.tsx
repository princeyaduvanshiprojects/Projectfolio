import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "accent" | "sky" | "success" | "warning" | "error" | "outline";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
        {
          "bg-bg-elevated text-text-muted border border-border-subtle": variant === "default",
          "bg-accent/15 text-accent border border-accent/25": variant === "accent",
          "bg-accent-sky/15 text-accent-sky border border-accent-sky/25": variant === "sky",
          "bg-success/15 text-success border border-success/25": variant === "success",
          "bg-warning/15 text-warning border border-warning/25": variant === "warning",
          "bg-error/15 text-error border border-error/25": variant === "error",
          "bg-transparent text-text-muted border border-border-main": variant === "outline",
        },
        className
      )}
      {...props}
    />
  );
}

export function statusBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case "Completed":
    case "Open Source":
      return "success";
    case "Looking for Contributors":
      return "sky";
    case "Prototype":
      return "accent";
    case "In Development":
    case "Idea":
      return "warning";
    default:
      return "default";
  }
}
