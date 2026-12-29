"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/lib/actions/notifications";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { NotificationItem } from "@/lib/types";

export function NotificationList({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const hasUnread = items.some((n) => !n.is_read);

  async function markRead(id: string) {
    await markNotificationReadAction(id);
    router.refresh();
  }

  async function markAll() {
    setBusy(true);
    await markAllNotificationsReadAction();
    setBusy(false);
    router.refresh();
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="You're all caught up"
        description="Contributor invitations, comments, replies, reviews, new followers, and featured alerts will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      {hasUnread && (
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" disabled={busy} onClick={markAll}>
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        </div>
      )}

      <div className="divide-y divide-border-subtle rounded-xl border border-border-main bg-bg-card">
        {items.map((n) => (
          <div
            key={n.id}
            className={cn(
              "flex items-start justify-between gap-4 p-4 transition-colors",
              !n.is_read && "bg-accent/5"
            )}
          >
            <div className="flex items-start gap-3">
              <Avatar src={n.actor?.avatar_url} name={n.actor?.full_name || "PF"} size="sm" />
              <div className="space-y-1">
                <p className="text-sm text-text-main">
                  <span className="font-semibold">
                    {n.actor?.full_name || "ProjectFolio"}
                  </span>{" "}
                  <span className="text-text-muted">{n.message}</span>
                </p>
                <div className="flex items-center gap-3 text-xs text-text-subtle">
                  <span>{formatRelativeTime(n.created_at)}</span>
                  {n.action_url && (
                    <Link
                      href={n.action_url}
                      onClick={() => !n.is_read && markRead(n.id)}
                      className="font-medium text-accent hover:underline"
                    >
                      View
                    </Link>
                  )}
                </div>
              </div>
            </div>
            {!n.is_read && (
              <button
                type="button"
                onClick={() => markRead(n.id)}
                className="shrink-0 text-xs font-medium text-accent-sky hover:underline cursor-pointer"
              >
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
