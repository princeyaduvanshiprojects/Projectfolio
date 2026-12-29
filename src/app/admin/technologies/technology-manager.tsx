"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createTechnologyAction } from "@/lib/actions/admin";
import { slugify } from "@/lib/utils";
import type { Technology } from "@/lib/types";

export function TechnologyManager({ technologies }: { technologies: Technology[] }) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("Framework");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await createTechnologyAction({
      name,
      slug: slugify(name),
      category,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Could not create technology.");
      return;
    }
    setName("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-xl border border-border-main bg-bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-text-main">Add Technology Tag</h2>
        {error && <p className="text-xs text-error">{error}</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="tech-name">Name</Label>
            <Input id="tech-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="PyTorch" />
          </div>
          <div>
            <Label htmlFor="tech-cat">Group</Label>
            <Input id="tech-cat" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="AI / ML" />
          </div>
        </div>
        <Button type="submit" size="sm" disabled={busy}>
          <Plus className="h-4 w-4" /> Add Technology
        </Button>
      </form>

      <div className="flex flex-wrap gap-2 rounded-xl border border-border-main bg-bg-card p-5">
        {technologies.length === 0 ? (
          <p className="text-sm text-text-muted">No technologies added yet. Run supabase/seed.sql to populate defaults.</p>
        ) : (
          technologies.map((t) => (
            <span
              key={t.id}
              className="rounded-md border border-border-main bg-bg-secondary px-3 py-1 font-mono text-xs text-text-main"
            >
              {t.name} <span className="text-text-subtle">· {t.category}</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
