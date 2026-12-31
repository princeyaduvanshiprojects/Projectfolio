"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import {
  forgotPasswordSchema,
  loginSchema,
  onboardingSchema,
  profileUpdateSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validation";
import { getSafeRedirectPath, sanitizeUrl } from "@/lib/utils";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}

export async function signUpAction(formData: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}): Promise<ActionResult<{ needsVerification: boolean }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) to connect.",
    };
  }

  const parsed = signupSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const needsVerification = !data.session;
  return { ok: true, data: { needsVerification } };
}

export async function loginAction(formData: {
  email: string;
  password: string;
  next?: string;
}): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) to connect.",
    };
  }

  const parsed = loginSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter a valid email and password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed, is_suspended")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.is_suspended) {
    await supabase.auth.signOut();
    return { ok: false, error: "This account has been suspended. Contact support for help." };
  }

  revalidatePath("/", "layout");
  const redirectTo =
    !profile || !profile.onboarding_completed
      ? "/onboarding"
      : getSafeRedirectPath(formData.next, "/dashboard");

  return { ok: true, data: { redirectTo } };
}

export async function resendVerificationEmailAction(formData: {
  email: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).",
    };
  }

  const parsed = forgotPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(formData: {
  email: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }
  const parsed = forgotPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function resetPasswordAction(formData: {
  password: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }
  const parsed = resetPasswordSchema.safeParse(formData);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please check your password fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return {
      ok: false,
      error:
        "Your password reset session has expired or is missing. Request a new reset link and try again.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function completeOnboardingAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }
  const parsed = onboardingSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in first." };

  const { data: existingProfile, error: lookupError } = await supabase
    .from("profiles")
    .select("id, onboarding_completed, terms_accepted_at, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (lookupError) {
    return { ok: false, error: lookupError.message };
  }

  if (existingProfile?.is_suspended) {
    return {
      ok: false,
      error: "This account has been suspended. Contact support for help.",
    };
  }

  const skillsArray = (parsed.data.skills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 25);

  const profileFields = {
    full_name: parsed.data.full_name,
    username: parsed.data.username.toLowerCase(),
    education: parsed.data.education,
    institution: parsed.data.institution,
    specialization: parsed.data.specialization,
    academic_year: parsed.data.academic_year,
    graduation_year: parsed.data.graduation_year,
    headline: parsed.data.headline || null,
    bio: parsed.data.bio || null,
    location: parsed.data.location || null,
    skills: skillsArray,
    onboarding_completed: true,
  };

  if (!existingProfile) {
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!serviceRoleKey || !supabaseUrl) {
      return {
        ok: false,
        error:
          "Your student profile record could not be initialized automatically. Please try signing in again or contact support.",
      };
    }

    const { createClient: createAdminClient } = await import("@supabase/supabase-js");
    const admin = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error: insertError } = await admin.from("profiles").insert({
      id: user.id,
      role: "student",
      is_suspended: false,
      ...profileFields,
      terms_accepted_at: new Date().toISOString(),
    });

    if (insertError) {
      if (insertError.code === "23505") {
        return {
          ok: false,
          error: "That username is already taken. Try another one.",
        };
      }
      return { ok: false, error: insertError.message };
    }

    revalidatePath("/", "layout");
    return { ok: true };
  }

  // Preserve an existing terms_accepted_at timestamp to satisfy the
  // enforce_profile_update_guard trigger from migration 0004.
  const updatePayload = existingProfile.terms_accepted_at
    ? profileFields
    : { ...profileFields, terms_accepted_at: new Date().toISOString() };

  const { data: updated, error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That username is already taken. Try another one." };
    }
    return { ok: false, error: error.message };
  }

  if (!updated) {
    return {
      ok: false,
      error: "Could not save your student profile. Please refresh and try again.",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateProfileAction(rawInput: unknown): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }
  const parsed = profileUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue?.message || "Please review the fields marked below.",
      fieldErrors,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  const basePayload = {
    full_name: parsed.data.full_name,
    username: parsed.data.username.toLowerCase(),
    headline: parsed.data.headline || null,
    bio: parsed.data.bio || null,
    avatar_url: sanitizeUrl(parsed.data.avatar_url),
    education: parsed.data.education,
    institution: parsed.data.institution,
    specialization: parsed.data.specialization || null,
    academic_year: parsed.data.academic_year || null,
    graduation_year: parsed.data.graduation_year ?? null,
    location: parsed.data.location || null,
    skills: parsed.data.skills,
    interests: parsed.data.interests,
    github_url: sanitizeUrl(parsed.data.github_url),
    linkedin_url: sanitizeUrl(parsed.data.linkedin_url),
    website_url: sanitizeUrl(parsed.data.website_url),
    visibility: parsed.data.visibility,
  };

  let { error } = await supabase
    .from("profiles")
    .update({
      ...basePayload,
      contact_email: parsed.data.contact_email || null,
      whatsapp_number: parsed.data.whatsapp_number || null,
    })
    .eq("id", user.id);

  // Gracefully support live databases where migration 0006 has not run yet
  if (error && (error.code === "PGRST204" || error.code === "42703")) {
    const fallback = await supabase
      .from("profiles")
      .update(basePayload)
      .eq("id", user.id);
    error = fallback.error;
    if (!error && (parsed.data.contact_email || parsed.data.whatsapp_number)) {
      revalidatePath("/dashboard", "layout");
      revalidatePath(`/u/${parsed.data.username}`);
      return {
        ok: false,
        error:
          "Profile saved, but run supabase/migrations/0006_profile_contact_links.sql in Supabase to enable saving public Email and WhatsApp fields.",
      };
    }
  }

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That username is already taken." };
    }
    return { ok: false, error: error.message };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath(`/u/${parsed.data.username}`);
  revalidatePath("/projects/[slug]", "page");
  return { ok: true };
}

export async function deleteAccountAction(): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase is not configured yet." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized." };

  // Delete profile and cascading content owned by the user via RLS
  const { error: profileError } = await supabase
    .from("profiles")
    .delete()
    .eq("id", user.id);

  if (profileError) {
    return { ok: false, error: profileError.message };
  }

  // If server-only service role key is present, also remove the auth.users record
  if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const { createClient: createAdminClient } = await import("@supabase/supabase-js");
      const admin = createAdminClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
      );
      await admin.auth.admin.deleteUser(user.id);
    } catch {
      // Profile data already deleted; sign out user cleanly.
    }
  }

  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  return { ok: true };
}
