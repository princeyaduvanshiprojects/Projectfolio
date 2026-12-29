import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { NotificationList } from "@/components/notifications/notification-list";
import type { NotificationItem } from "@/lib/types";

export const metadata = {
  title: "Notifications",
};

export default async function NotificationsPage() {
  const { userId, supabaseConfigured } = await getCurrentUserAndProfile();
  let items: NotificationItem[] = [];

  if (supabaseConfigured && userId) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("notifications")
      .select(
        "*, actor:profiles!notifications_actor_id_fkey(id, username, full_name, avatar_url)"
      )
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    items = (data || []) as NotificationItem[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">Notifications</h1>
        <p className="mt-1 text-sm text-text-muted">
          Updates on contributor invitations, technical reviews, comments, and followers.
        </p>
      </div>
      <NotificationList items={items} />
    </div>
  );
}
