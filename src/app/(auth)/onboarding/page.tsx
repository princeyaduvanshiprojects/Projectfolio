import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/lib/actions/auth";
import { DEFAULT_ACADEMIC_PROGRAMS } from "@/lib/constants";
import { getSafeRedirectPath } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { OnboardingForm } from "./onboarding-form";

export const metadata = {
  title: "Student Onboarding",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [sp, { userId, profile, supabaseConfigured }] = await Promise.all([
    searchParams,
    getCurrentUserAndProfile(),
  ]);
  const nextPath = getSafeRedirectPath(sp.next, "/dashboard");

  if (supabaseConfigured && !userId) {
    const onboardingUrl =
      nextPath !== "/dashboard"
        ? `/onboarding?next=${encodeURIComponent(nextPath)}`
        : "/onboarding";
    redirect(`/login?next=${encodeURIComponent(onboardingUrl)}`);
  }

  if (supabaseConfigured && profile?.is_suspended) {
    return (
      <div className="space-y-4 rounded-2xl border border-error/30 bg-bg-card/85 p-6 text-center shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-error/15 text-error">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-text-main">Account suspended</h1>
        <p className="text-sm text-text-muted">
          This account has been suspended and cannot complete onboarding or publish content.
        </p>
        <form action={signOutAction}>
          <Button type="submit" variant="secondary" className="w-full">
            Log Out
          </Button>
        </form>
      </div>
    );
  }

  if (supabaseConfigured && profile?.onboarding_completed) {
    redirect(nextPath);
  }

  let programs: string[] = [...DEFAULT_ACADEMIC_PROGRAMS];
  if (supabaseConfigured) {
    try {
      const supabase = await createClient();
      const { data } = await supabase
        .from("education_programs")
        .select("name")
        .eq("is_active", true)
        .order("name");
      if (data && data.length > 0) {
        programs = data.map((p) => p.name);
      }
    } catch {
      // Fallback to default programs list
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card/85 p-6 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Complete your student profile
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Choose your unique username and tell the community what you study and build.
        </p>
      </div>
      <OnboardingForm
        profile={profile}
        educationPrograms={programs}
        nextPath={nextPath}
      />
    </div>
  );
}
