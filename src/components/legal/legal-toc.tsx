"use client";

import * as React from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TocItem {
  id: string;
  label: string;
  number?: string;
}

interface LegalTocProps {
  items: TocItem[];
  title?: string;
}

export function LegalToc({ items, title = "On this page" }: LegalTocProps) {
  const [activeId, setActiveId] = React.useState<string>(items[0]?.id || "");
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    if (items.length === 0) return;

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-96px 0px -65% 0px",
        threshold: [0, 0.25, 0.5],
      }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  function handleSelect(id: string) {
    setActiveId(id);
    setMobileOpen(false);
  }

  return (
    <>
      {/* Mobile / Tablet Collapsible Section Navigator */}
      <div className="mb-8 rounded-xl border border-border-subtle bg-bg-card lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-text-main cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <List className="h-4 w-4 text-accent" />
            {title}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 text-text-muted transition-transform duration-150",
              mobileOpen && "rotate-180"
            )}
          />
        </button>

        {mobileOpen && (
          <nav
            aria-label={title}
            className="border-t border-border-subtle px-2 py-2"
          >
            <ul className="space-y-0.5">
              {items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={() => handleSelect(item.id)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
                        isActive
                          ? "bg-accent/10 font-medium text-accent"
                          : "text-text-muted hover:bg-surface-hover hover:text-text-main"
                      )}
                    >
                      {item.number && (
                        <span className="font-mono text-xs tabular-nums text-text-subtle">
                          {item.number}
                        </span>
                      )}
                      <span>{item.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      {/* Desktop Sticky Sidebar TOC */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-text-subtle">
            {title}
          </p>
          <nav aria-label={title} className="border-l border-border-subtle">
            <ul className="space-y-1">
              {items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={() => handleSelect(item.id)}
                      className={cn(
                        "-ml-px flex items-start gap-2 border-l-2 py-1.5 pl-4 pr-2 text-[13px] leading-snug transition-colors",
                        isActive
                          ? "border-accent font-medium text-text-main"
                          : "border-transparent text-text-muted hover:border-border-main hover:text-text-main"
                      )}
                    >
                      {item.number && (
                        <span
                          className={cn(
                            "shrink-0 font-mono text-[11px] tabular-nums pt-[1px]",
                            isActive ? "text-accent" : "text-text-subtle"
                          )}
                        >
                          {item.number}
                        </span>
                      )}
                      <span>{item.label}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>
    </>
  );
}
