"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  onChange?: (val: number) => void;
  readonly?: boolean;
  size?: "sm" | "md";
  label?: string;
}

export function StarRating({
  value,
  onChange,
  readonly = false,
  size = "md",
  label,
}: StarRatingProps) {
  const iconClass = size === "sm" ? "h-3.5 w-3.5" : "h-5 w-5";

  return (
    <div
      className="inline-flex items-center gap-0.5"
      role={readonly ? "img" : "radiogroup"}
      aria-label={label || `Rating: ${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(value);
        if (readonly) {
          return (
            <Star
              key={star}
              className={cn(
                iconClass,
                filled ? "fill-warning text-warning" : "text-border-main"
              )}
            />
          );
        }
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            onClick={() => onChange?.(star)}
            className="p-0.5 transition-transform hover:scale-110 focus-visible:outline-none cursor-pointer"
          >
            <Star
              className={cn(
                iconClass,
                filled ? "fill-warning text-warning" : "text-text-subtle hover:text-warning/60"
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
