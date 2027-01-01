"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured, resolveSiteUrlFromHeaders } from "@/lib/supabase/env";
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

function mapAuthError(
  message: string,
  context: "login" | "signup" | "resend" | "reset"
): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please check your credentials and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please verify your email address before logging in. You can resend the confirmation link below.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered") ||
    lower.includes("email address is already")
  ) {
    return "An account with this email already exists. Please log in or reset your password.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Too many attempts right now. Please wait a minute and try again.";
  }
  if (lower.includes("weak password") || lower.includes("password should be")) {
    return "Please choose a stronger password with at least 8 characters.";
  }
  if (context === "login") return message || "Unable to sign in. Please try again.";
  if (context === "signup") return message || "Unable to create account. Please try again.";
  return message || "Unable to complete request. Please try again.";
}

export async function signUpAction(formData: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  next?: string;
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

  try {
    const [supabase, headerStore] = await Promise.all([createClient(), headers()]);
    const siteUrl = resolveSiteUrlFromHeaders(headerStore);
    const safeNext = getSafeRedirectPath(formData.next, "/onboarding");
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      options: {
        data: { full_name: parsed.data.fullName },
        emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error) {
      return { ok: false, error: mapAuthError(error.message, "signup") };
    }

    // With email enumeration protection enabled, Supabase returns a user with
    // an empty identities array instead of an error for already-registered emails.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        error:
          "An account with this email already exists. Please log in or reset your password.",
      };
    }

    const needsVerification = !data.session;
    if (!needsVerification) {
      revalidatePath("/", "layout");
    }
    return { ok: true, data: { needsVerification } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthError(err.message, "signup")
          : "Unable to create account right now. Please try again.",
    };
  }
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

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
    });

    if (error) {
      return { ok: false, error: mapAuthError(error.message, "login") };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, is_suspended")
      .eq("id", data.user.id)
      .maybeSingle();

    if (profile?.is_suspended) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "This account has been suspended. Contact support for help.",
      };
    }

    revalidatePath("/", "layout");
    const safeNext = getSafeRedirectPath(formData.next, "/dashboard");
    const redirectTo =
      !profile || !profile.onboarding_completed
        ? safeNext !== "/dashboard"
          ? `/onboarding?next=${encodeURIComponent(safeNext)}`
          : "/onboarding"
        : safeNext;

    return { ok: true, data: { redirectTo } };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthError(err.message, "login")
          : "Unable to sign in right now. Please try again.",
    };
  }
}

export async function resendVerificationEmailAction(formData: {
  email: string;
  next?: string;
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

  try {
    const [supabase, headerStore] = await Promise.all([createClient(), headers()]);
    const siteUrl = resolveSiteUrlFromHeaders(headerStore);
    const safeNext = getSafeRedirectPath(formData.next, "/onboarding");
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: parsed.data.email.toLowerCase(),
      options: {
        emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      },
    });

    if (error) {
      return { ok: false, error: mapAuthError(error.message, "resend") };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthError(err.message, "resend")
          : "Could not resend verification email. Please try again.",
    };
  }
}

export async function signOutAction() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Proceed to revalidate and redirect cleanly even if remote revoke fails.
    }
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

  try {
    const [supabase, headerStore] = await Promise.all([createClient(), headers()]);
    const siteUrl = resolveSiteUrlFromHeaders(headerStore);
    const { error } = await supabase.auth.resetPasswordForEmail(
      parsed.data.email.toLowerCase(),
      {
        redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
      }
    );

    if (error) {
      return { ok: false, error: mapAuthError(error.message, "reset") };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? mapAuthError(err.message, "reset")
          : "Unable to send reset email right now. Please try again.",
    };
  }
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
          "Your profile record could not be initialized automatically. Please try signing in again or contact support.",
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
      error: "Could not save your profile. Please refresh and try again.",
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

  const contactPayload = {
    contact_email: parsed.data.contact_email || null,
    whatsapp_number: parsed.data.whatsapp_number || null,
  };
  const socialPayload = {
    instagram_url: sanitizeUrl(parsed.data.instagram_url),
    twitter_url: sanitizeUrl(parsed.data.twitter_url),
    youtube_url: sanitizeUrl(parsed.data.youtube_url),
  };

  let { error } = await supabase
    .from("profiles")
    .update({
      ...basePayload,
      ...contactPayload,
      ...socialPayload,
    })
    .eq("id", user.id);

  // Gracefully support live databases where migration 0006 and/or 0008 has not run yet
  if (error && (error.code === "PGRST204" || error.code === "42703")) {
    let savedSocial = false;
    let savedContact = false;

    const tryContactOnly = await supabase
      .from("profiles")
      .update({ ...basePayload, ...contactPayload })
      .eq("id", user.id);

    if (!tryContactOnly.error) {
      error = null;
      savedContact = true;
    } else if (tryContactOnly.error.code === "PGRST204" || tryContactOnly.error.code === "42703") {
      const trySocialOnly = await supabase
        .from("profiles")
        .update({ ...basePayload, ...socialPayload })
        .eq("id", user.id);

      if (!trySocialOnly.error) {
        error = null;
        savedSocial = true;
      } else if (trySocialOnly.error.code === "PGRST204" || trySocialOnly.error.code === "42703") {
        const fallback = await supabase
          .from("profiles")
          .update(basePayload)
          .eq("id", user.id);
        error = fallback.error;
      } else {
        error = trySocialOnly.error;
      }
    } else {
      error = tryContactOnly.error;
    }

    if (!error) {
      const missingMigrations: string[] = [];
      if (
        !savedSocial &&
        (socialPayload.instagram_url || socialPayload.twitter_url || socialPayload.youtube_url)
      ) {
        missingMigrations.push("0008_profile_social_links.sql (Instagram, X, YouTube)");
      }
      if (!savedContact && (contactPayload.contact_email || contactPayload.whatsapp_number)) {
        missingMigrations.push("0006_profile_contact_links.sql (Email, WhatsApp)");
      }
      if (missingMigrations.length > 0) {
        revalidatePath("/dashboard", "layout");
        revalidatePath(`/u/${parsed.data.username}`);
        return {
          ok: false,
          error: `Profile saved, but run supabase/migrations/${missingMigrations.join(" and ")} in Supabase to enable saving those fields.`,
        };
      }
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
