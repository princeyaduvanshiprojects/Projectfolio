import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { ProfileForm } from "@/components/profile/profile-form";
import { EmptyState } from "@/components/ui/feedback";
import { Settings } from "lucide-react";

export const metadata = {
  title: "Profile Settings",
};

export default async function SettingsPage() {
  const { profile } = await getCurrentUserAndProfile();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Profile &amp; Account Settings
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Update your academic details, technical skills, links, and privacy preferences.
        </p>
      </div>

      {profile ? (
        <ProfileForm profile={profile} />
      ) : (
        <EmptyState
          icon={Settings}
          title="Sign in with Supabase to manage settings"
          description="Once your Supabase credentials are configured and you sign in, you can edit your profile and visibility preferences here."
        />
      )}
    </div>
  );
}
