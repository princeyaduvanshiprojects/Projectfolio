import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function createAdminClientIfConfigured(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("Admin Supabase client must never run in browser code.");
  }

  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();

  if (!serviceRoleKey || !supabaseUrl) {
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
