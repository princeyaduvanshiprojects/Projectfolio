"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { createCategoryAction, toggleCategoryActiveAction } from "@/lib/actions/admin";
import { slugify } from "@/lib/utils";
import type { Category } from "@/lib/types";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await createCategoryAction({
      name,
      slug: slugify(name),
      description,
      is_active: true,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Could not create category.");
      return;
    }
    setName("");
    setDescription("");
    router.refresh();
  }

  async function toggle(c: Category) {
    await toggleCategoryActiveAction(c.id, !c.is_active);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="rounded-xl border border-border-main bg-bg-card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-text-main">Add New Category</h2>
        {error && <p className="text-xs text-error">{error}</p>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="cat-name">Category name</Label>
            <Input id="cat-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Cloud & DevOps" />
          </div>
          <div>
            <Label htmlFor="cat-desc">Description</Label>
            <Input id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short domain description..." />
          </div>
        </div>
        <Button type="submit" size="sm" disabled={busy}>
          <Plus className="h-4 w-4" /> Add Category
        </Button>
      </form>

      <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-text-main">{c.name}</p>
                <span className="font-mono text-xs text-text-subtle">/{c.slug}</span>
                <Badge variant={c.is_active ? "success" : "default"}>
                  {c.is_active ? "Active" : "Disabled"}
                </Badge>
              </div>
              {c.description && <p className="text-xs text-text-muted mt-0.5">{c.description}</p>}
            </div>
            <Button variant="outline" size="sm" onClick={() => toggle(c)}>
              {c.is_active ? "Disable" : "Enable"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
