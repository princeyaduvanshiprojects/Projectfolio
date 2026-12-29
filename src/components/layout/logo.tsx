import Link from "next/link";
import { Layers } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-text-main hover:opacity-90 transition-opacity",
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white shadow-sm">
        <Layers className="h-4 w-4" strokeWidth={2.2} />
      </span>
      <span className="text-base font-bold">
        Project<span className="text-accent">Folio</span>
      </span>
    </Link>
  );
}
