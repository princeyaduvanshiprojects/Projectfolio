import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { formatDate } from "@/lib/utils";
import { UserSuspendButton } from "./user-suspend-button";
import type { Profile } from "@/lib/types";

export const metadata = {
  title: "Admin — Users",
};

export default async function AdminUsersPage() {
  let users: Profile[] = [];
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    users = (data || []) as Profile[];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">User Management</h1>
        <p className="mt-1 text-sm text-text-muted">Review registered students, roles, and account status.</p>
      </div>

      <div className="rounded-xl border border-border-main bg-bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle bg-bg-secondary/60 text-xs text-text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-5 py-3 font-medium">Program</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Joined</th>
                <th className="px-5 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-text-muted">
                    No registered users found yet.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <Link href={`/u/${u.username}`} className="flex items-center gap-2.5 hover:text-accent">
                        <Avatar src={u.avatar_url} name={u.full_name} size="sm" />
                        <div>
                          <p className="font-medium text-text-main">{u.full_name}</p>
                          <p className="text-xs text-text-subtle">@{u.username}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-text-muted">
                      {[u.education, u.institution].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex gap-1.5">
                        <Badge variant={u.role === "admin" ? "accent" : "default"}>{u.role}</Badge>
                        {u.is_suspended && <Badge variant="error">Suspended</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-text-muted">{formatDate(u.created_at)}</td>
                    <td className="px-5 py-3 text-right">
                      {u.role !== "admin" && (
                        <UserSuspendButton userId={u.id} isSuspended={u.is_suspended} />
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
