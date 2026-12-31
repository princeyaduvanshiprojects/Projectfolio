"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SITE_CONTACT } from "@/lib/site-contact";
import type { ActionResult } from "./auth";

const CONTACT_CATEGORIES = [
  "General Support",
  "Bug Report",
  "Community Report",
  "Partnership / Institutional",
  "Privacy & Data Request",
  "Feature Feedback",
] as const;

const contactSchema = z.object({
  full_name: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  category: z.enum(CONTACT_CATEGORIES, {
    message: "Please select an inquiry category.",
  }),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters.").max(160),
  message: z
    .string()
    .trim()
    .min(15, "Please share at least 15 characters so we can help effectively.")
    .max(4000, "Message must be under 4000 characters."),
  // Hidden honeypot field for automated spam filtering
  website: z.string().optional(),
});

export type ContactFormInput = z.infer<typeof contactSchema>;

export async function submitContactMessageAction(
  rawInput: ContactFormInput
): Promise<ActionResult<{ submittedAt: string }>> {
  const parsed = contactSchema.safeParse(rawInput);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message || "Please review the highlighted fields." };
  }

  // Silently accept honeypot triggers so spam bots don't learn the check
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return { ok: true, data: { submittedAt: new Date().toISOString() } };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: `Direct form storage is currently offline. Please email us at ${SITE_CONTACT.email} or call ${SITE_CONTACT.phoneDisplay}.`,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("contact_messages").insert({
      user_id: user?.id ?? null,
      full_name: parsed.data.full_name,
      email: parsed.data.email,
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    if (error) {
      // Honest handling when the migration hasn't been executed on the connected DB yet
      if (
        error.code === "42P01" ||
        error.message.includes("contact_messages") ||
        error.message.includes("schema cache")
      ) {
        return {
          ok: false,
          error: `The online inbox is awaiting final database activation. Please email us directly at ${SITE_CONTACT.email} or message us on WhatsApp at ${SITE_CONTACT.phoneDisplay}.`,
        };
      }
      return {
        ok: false,
        error: "Unable to send your message right now. Please try again or email us directly.",
      };
    }

    return { ok: true, data: { submittedAt: new Date().toISOString() } };
  } catch {
    return {
      ok: false,
      error: `An unexpected error occurred while submitting. Please email us at ${SITE_CONTACT.email}.`,
    };
  }
}
