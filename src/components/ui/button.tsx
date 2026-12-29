import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-main disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
    {
      "bg-accent text-accent-fg hover:bg-accent-hover font-semibold shadow-sm": variant === "primary",
      "bg-bg-elevated text-text-main border border-border-main hover:bg-surface-hover": variant === "secondary",
      "border border-border-main bg-transparent text-text-main hover:bg-surface-hover": variant === "outline",
      "bg-transparent text-text-muted hover:bg-surface-hover hover:text-text-main": variant === "ghost",
      "bg-error text-white hover:opacity-90": variant === "danger",
    },
    {
      "h-8 px-3 text-xs": size === "sm",
      "h-10 px-4 text-sm": size === "md",
      "h-12 px-6 text-base": size === "lg",
      "h-9 w-9 p-0": size === "icon",
    },
    className
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={buttonClasses(variant, size, className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
