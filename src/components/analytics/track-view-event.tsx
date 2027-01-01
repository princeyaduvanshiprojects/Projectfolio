"use client";

import * as React from "react";
import { trackProfileView, trackProjectView } from "@/lib/analytics/ga4";

type TrackViewEventProps =
  | {
      type: "project_view";
      projectSlug: string;
      category?: string | null;
      projectType?: string | null;
      status?: string | null;
    }
  | {
      type: "profile_view";
      profileHandle: string;
      projectsCount?: number;
      contributionsCount?: number;
    };

export function TrackViewEvent(props: TrackViewEventProps) {
  const trackedKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const key =
      props.type === "project_view"
        ? `project:${props.projectSlug}`
        : `profile:${props.profileHandle}`;

    if (trackedKeyRef.current === key) return;
    trackedKeyRef.current = key;

    if (props.type === "project_view") {
      trackProjectView({
        projectSlug: props.projectSlug,
        category: props.category,
        projectType: props.projectType,
        status: props.status,
      });
    } else {
      trackProfileView({
        profileHandle: props.profileHandle,
        projectsCount: props.projectsCount,
        contributionsCount: props.contributionsCount,
      });
    }
  }, [props]);

  return null;
}
