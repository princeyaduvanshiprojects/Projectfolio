import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { CategoryManager } from "./category-manager";
import type { Category } from "@/lib/types";

export const metadata = { title: "Admin — Categories" };

export default async function AdminCategoriesPage() {
  let categories: Category[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase.from("categories").select("*").order("name");
    categories = (data || []) as Category[];
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Category Management</h1>
        <p className="mt-1 text-sm text-text-muted">Manage project domains available across ProjectFolio.</p>
      </div>
      <CategoryManager categories={categories} />
    </div>
  );
}
