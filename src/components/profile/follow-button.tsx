"use client";

import * as React from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toggleFollowAction } from "@/lib/actions/community";

interface FollowButtonProps {
  targetUserId: string;
  username: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
}

export function FollowButton({
  targetUserId,
  username,
  initialFollowing,
  isAuthenticated,
}: FollowButtonProps) {
  const [following, setFollowing] = React.useState(initialFollowing);
  const [loading, setLoading] = React.useState(false);

  async function handleToggle() {
    if (!isAuthenticated || loading) return;
    setLoading(true);
    const prev = following;
    setFollowing(!prev);
    const res = await toggleFollowAction(targetUserId, username);
    if (!res.ok) setFollowing(prev);
    setLoading(false);
  }

  if (!isAuthenticated) return null;

  return (
    <Button
      variant={following ? "secondary" : "primary"}
      size="sm"
      onClick={handleToggle}
      disabled={loading}
    >
      {following ? (
        <>
          <UserCheck className="h-4 w-4" />
          Following
        </>
      ) : (
        <>
          <UserPlus className="h-4 w-4" />
          Follow
        </>
      )}
    </Button>
  );
}
