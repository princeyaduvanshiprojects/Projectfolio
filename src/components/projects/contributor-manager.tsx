"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { CONTRIBUTOR_ROLES } from "@/lib/constants";
import {
  inviteContributorAction,
  removeContributorAction,
} from "@/lib/actions/contributors";
import type { ProjectContributor } from "@/lib/types";

interface ContributorManagerProps {
  projectId: string;
  contributors: ProjectContributor[];
}

export function ContributorManager({
  projectId,
  contributors,
}: ContributorManagerProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = React.useState("");
  const [role, setRole] = React.useState<string>(CONTRIBUTOR_ROLES[1]);
  const [description, setDescription] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    const res = await inviteContributorAction({
      project_id: projectId,
      identifier,
      role,
      contribution_description: description,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Could not send invitation.");
      return;
    }
    setSuccess("Invitation sent! Public attribution activates once accepted.");
    setIdentifier("");
    setDescription("");
    router.refresh();
  }

  async function handleRemove(id: string) {
    setError(null);
    const res = await removeContributorAction(id);
    if (!res.ok) {
      setError(res.error || "Could not remove contributor.");
      return;
    }
    router.refresh();
  }

  return (
    <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-text-main">Contributor Recognition</h2>
        <p className="text-xs text-text-muted mt-0.5">
          Invite teammates by username or email. Pending invitations stay private and only appear publicly after the contributor accepts.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleInvite} className="space-y-4 rounded-xl border border-border-subtle bg-bg-secondary/50 p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contrib-id">Student username or email</Label>
            <Input
              id="contrib-id"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="@aarav-dev or email@example.com"
            />
          </div>
          <div>
            <Label htmlFor="contrib-role">Contributor role</Label>
            <Select
              id="contrib-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {CONTRIBUTOR_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="contrib-desc">Contribution description</Label>
          <Textarea
            id="contrib-desc"
            required
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g., Designed the PCB layout and wrote ESP32 MQTT firmware."
          />
        </div>
        <Button type="submit" size="sm" disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          Send Invitation
        </Button>
      </form>

      {contributors.length > 0 && (
        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
          {contributors.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  src={c.profile?.avatar_url}
                  name={c.profile?.full_name || c.invited_email}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-medium text-text-main">
                      {c.profile ? `${c.profile.full_name} (@${c.profile.username})` : c.invited_email}
                    </p>
                    <Badge variant="sky">{c.role}</Badge>
                    <Badge
                      variant={
                        c.invitation_status === "accepted"
                          ? "success"
                          : c.invitation_status === "declined"
                          ? "error"
                          : "warning"
                      }
                    >
                      {c.invitation_status}
                    </Badge>
                  </div>
                  {c.contribution_description && (
                    <p className="mt-0.5 text-xs text-text-muted truncate">
                      {c.contribution_description}
                    </p>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove contributor"
                onClick={() => handleRemove(c.id)}
              >
                <Trash2 className="h-4 w-4 text-text-subtle hover:text-error" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
