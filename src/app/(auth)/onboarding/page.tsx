import { redirect } from "next/navigation";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_ACADEMIC_PROGRAMS } from "@/lib/constants";
import { OnboardingForm } from "./onboarding-form";

export const metadata = {
  title: "Student Onboarding",
};

export default async function OnboardingPage() {
  const { userId, profile, supabaseConfigured } = await getCurrentUserAndProfile();

  if (supabaseConfigured && !userId) {
    redirect("/login?next=/onboarding");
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">
          Complete your student profile
        </h1>
        <p className="mt-1.5 text-sm text-text-muted">
          Choose your unique username and tell the community what you study and build.
        </p>
      </div>
      <OnboardingForm profile={profile} educationPrograms={programs} />
    </div>
  );
}
