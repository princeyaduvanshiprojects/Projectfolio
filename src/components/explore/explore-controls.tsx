"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { PROJECT_STATUSES, PROJECT_TYPES } from "@/lib/constants";
import { trackProjectSearch } from "@/lib/analytics/ga4";
import type { Category, Technology } from "@/lib/types";

interface ExploreControlsProps {
  categories: Category[];
  technologies: Technology[];
}

export function ExploreControls({ categories, technologies }: ExploreControlsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = React.useTransition();
  const [query, setQuery] = React.useState(searchParams.get("q") || "");
  const [showFilters, setShowFilters] = React.useState(false);

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    if (value || key === "q") {
      trackProjectSearch({
        searchTerm: params.get("q") || undefined,
        category: params.get("category") || undefined,
        projectType: params.get("type") || undefined,
        tech: params.get("tech") || undefined,
        status: params.get("status") || undefined,
        team: params.get("team") || undefined,
        sort: params.get("sort") || undefined,
      });
    }
    startTransition(() => {
      router.push(`/explore?${params.toString()}`);
    });
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    updateParam("q", query.trim());
  }

  function clearAll() {
    setQuery("");
    startTransition(() => {
      router.push("/explore");
    });
  }

  const hasFilters = Boolean(
    searchParams.get("q") ||
      searchParams.get("category") ||
      searchParams.get("type") ||
      searchParams.get("tech") ||
      searchParams.get("status") ||
      searchParams.get("team")
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={handleSearch} className="relative flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle" />
            <Input
              aria-label="Search projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, description, tech, or project type..."
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <div className="flex gap-2">
          <Select
            aria-label="Sort projects"
            value={searchParams.get("sort") || "latest"}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="w-44"
          >
            <option value="latest">Latest</option>
            <option value="updated">Recently Updated</option>
            <option value="views">Most Viewed</option>
            <option value="likes">Most Liked</option>
            <option value="bookmarks">Most Bookmarked</option>
          </Select>

          <Button
            variant="secondary"
            className="md:hidden"
            onClick={() => setShowFilters((s) => !s)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid md:grid-cols-5 ${
          showFilters ? "grid" : "hidden"
        }`}
      >
        <Select
          aria-label="Filter by category"
          value={searchParams.get("category") || ""}
          onChange={(e) => updateParam("category", e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by project type"
          value={searchParams.get("type") || ""}
          onChange={(e) => updateParam("type", e.target.value)}
        >
          <option value="">All Project Types</option>
          {PROJECT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by technology"
          value={searchParams.get("tech") || ""}
          onChange={(e) => updateParam("tech", e.target.value)}
        >
          <option value="">All Technologies</option>
          {technologies.map((tech) => (
            <option key={tech.id} value={tech.slug}>
              {tech.name}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by status"
          value={searchParams.get("status") || ""}
          onChange={(e) => updateParam("status", e.target.value)}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>

        <Select
          aria-label="Filter by team or solo"
          value={searchParams.get("team") || "all"}
          onChange={(e) => updateParam("team", e.target.value === "all" ? "" : e.target.value)}
        >
          <option value="all">Team &amp; Individual</option>
          <option value="team">Team Projects</option>
          <option value="solo">Individual Projects</option>
        </Select>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-text-main cursor-pointer"
          >
            <X className="h-3.5 w-3.5" /> Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}
