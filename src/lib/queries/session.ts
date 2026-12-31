import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile } from "@/lib/types";

export interface CurrentSessionResult {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  unreadNotifications: number;
  supabaseConfigured: boolean;
}

// Memoized per server request with React.cache() so Navbar, Layout, and Page
// share one single Supabase Auth + profile + notifications fetch instead of 2–3x duplicates.
export const getCurrentUserAndProfile = cache(
  async (): Promise<CurrentSessionResult> => {
    if (!isSupabaseConfigured()) {
      return {
        userId: null,
        email: null,
        profile: null,
        unreadNotifications: 0,
        supabaseConfigured: false,
      };
    }

    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return {
          userId: null,
          email: null,
          profile: null,
          unreadNotifications: 0,
          supabaseConfigured: true,
        };
      }

      const [{ data: profile }, { count: unreadCount }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("recipient_id", user.id)
          .eq("is_read", false),
      ]);

      return {
        userId: user.id,
        email: user.email ?? null,
        profile: (profile as Profile) ?? null,
        unreadNotifications: unreadCount ?? 0,
        supabaseConfigured: true,
      };
    } catch {
      return {
        userId: null,
        email: null,
        profile: null,
        unreadNotifications: 0,
        supabaseConfigured: true,
      };
    }
  }
);
