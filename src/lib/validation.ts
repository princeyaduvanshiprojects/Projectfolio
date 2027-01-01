import { z } from "zod";
import { PROJECT_STATUSES, PROJECT_TYPES, REPORT_REASONS } from "./constants";

const optionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith("/")) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    },
    { message: "Must be a valid http(s) URL" }
  );

export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Username must be at least 3 characters")
  .max(30, "Username must be 30 characters or fewer")
  .regex(
    /^[a-z0-9](?:[a-z0-9_-]*[a-z0-9])?$/,
    "Use lowercase letters, numbers, hyphens, or underscores (no spaces)"
  );

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: "You must accept the terms and community guidelines",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(80),
  username: usernameSchema,
  education: z.string().trim().min(2, "Select your academic qualification"),
  institution: z.string().trim().min(2, "Enter your college or university").max(150),
  specialization: z.string().trim().min(2, "Enter your branch or specialization").max(120),
  academic_year: z.string().trim().min(2, "Select your academic year"),
  graduation_year: z.coerce.number().int().min(1990).max(2036),
  headline: z.string().trim().max(140).optional().or(z.literal("")),
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  location: z.string().trim().max(100).optional().or(z.literal("")),
  skills: z.string().trim().max(400).optional().or(z.literal("")),
  accept_terms: z.boolean().refine((v) => v === true, {
    message: "Please accept the terms and community guidelines",
  }),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(80, "Full name must be 80 characters or fewer"),
  username: usernameSchema,
  headline: z.string().trim().max(220, "Professional headline must be 220 characters or fewer").optional().or(z.literal("")),
  bio: z.string().trim().max(1500, "Biography must be 1500 characters or fewer").optional().or(z.literal("")),
  avatar_url: optionalUrlSchema,
  education: z.string().trim().min(2, "Academic qualification is required"),
  institution: z.string().trim().min(2, "Institution is required").max(150, "Institution must be 150 characters or fewer"),
  specialization: z.string().trim().max(120, "Specialization must be 120 characters or fewer").optional().or(z.literal("")),
  academic_year: z.string().trim().max(60).optional().or(z.literal("")),
  graduation_year: z.coerce.number().int("Enter a valid graduation year").min(1990, "Graduation year must be 1990 or later").max(2036, "Graduation year must be 2036 or earlier").optional(),
  location: z.string().trim().max(100, "Location must be 100 characters or fewer").optional().or(z.literal("")),
  skills: z.array(z.string().trim().min(1).max(40, "Each skill must be 40 characters or fewer")).max(25, "Add up to 25 skills").default([]),
  interests: z.array(z.string().trim().min(1).max(40, "Each interest must be 40 characters or fewer")).max(20, "Add up to 20 interests").default([]),
  github_url: optionalUrlSchema,
  linkedin_url: optionalUrlSchema,
  website_url: optionalUrlSchema,
  instagram_url: optionalUrlSchema,
  twitter_url: optionalUrlSchema,
  youtube_url: optionalUrlSchema,
  contact_email: z
    .string()
    .trim()
    .email("Enter a valid public email address")
    .max(160, "Email must be 160 characters or fewer")
    .optional()
    .or(z.literal("")),
  whatsapp_number: z
    .string()
    .trim()
    .max(120, "Enter a valid WhatsApp number or wa.me link")
    .refine(
      (val) => {
        if (!val) return true;
        if (val.startsWith("http://") || val.startsWith("https://")) {
          try {
            const parsed = new URL(val);
            return (
              parsed.hostname === "wa.me" ||
              parsed.hostname.endsWith(".wa.me") ||
              parsed.hostname === "api.whatsapp.com"
            );
          } catch {
            return false;
          }
        }
        const digits = val.replace(/\D/g, "");
        return digits.length >= 8 && digits.length <= 15;
      },
      { message: "Enter a valid WhatsApp number (with country code) or wa.me link" }
    )
    .optional()
    .or(z.literal("")),
  visibility: z.enum(["public", "private"]).default("public"),
});

export const projectSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  slug: z
    .string()
    .trim()
    .min(3, "Slug must be at least 3 characters")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens")
    .optional()
    .or(z.literal("")),
  tagline: z.string().trim().min(10, "Write a short tagline (at least 10 characters)").max(180),
  description: z.string().trim().min(20, "Provide a clear overview (at least 20 characters)").max(10000),
  problem_statement: z.string().trim().max(5000).optional().or(z.literal("")),
  solution: z.string().trim().max(5000).optional().or(z.literal("")),
  target_audience: z.string().trim().max(1000).optional().or(z.literal("")),
  how_it_works: z.string().trim().max(6000).optional().or(z.literal("")),
  features: z.string().trim().max(4000).optional().or(z.literal("")),
  achievements: z.string().trim().max(2000).optional().or(z.literal("")),
  academic_context: z.string().trim().max(300).optional().or(z.literal("")),
  category_id: z.string().uuid("Select a valid category").optional().or(z.literal("")),
  project_type: z.enum(PROJECT_TYPES),
  status: z.enum(PROJECT_STATUSES),
  visibility: z.enum(["public", "unlisted", "private"]).default("public"),
  is_draft: z.boolean().default(false),
  cover_image_url: optionalUrlSchema,
  github_url: optionalUrlSchema,
  demo_url: optionalUrlSchema,
  documentation_url: optionalUrlSchema,
  video_url: optionalUrlSchema,
  paper_url: optionalUrlSchema,
  technology_ids: z.array(z.string().uuid()).max(20).default([]),
  custom_technologies: z.string().trim().max(300).optional().or(z.literal("")),
  gallery_urls: z
    .array(
      z.object({
        url: z
          .string()
          .trim()
          .refine(
            (val) => {
              if (!val) return false;
              if (val.startsWith("/")) return true;
              try {
                const u = new URL(val);
                return u.protocol === "https:" || u.protocol === "http:";
              } catch {
                return false;
              }
            },
            { message: "Each reference image must be a valid http(s) URL" }
          ),
        alt_text: z.string().trim().max(200).optional(),
      })
    )
    .max(12, "You can attach up to 12 reference images per project")
    .default([]),
});

const INVITE_EMAIL_SCHEMA = z.string().trim().email("Invalid email");

export const contributorInviteSchema = z.object({
  project_id: z.string().uuid(),
  identifier: z
    .string()
    .trim()
    .min(2, "Enter a username or email")
    .refine(
      (val) => {
        const cleaned = val.replace(/^@/, "");
        if (cleaned.includes("@")) {
          return INVITE_EMAIL_SCHEMA.safeParse(cleaned).success;
        }
        return /^[a-z0-9_.-]{2,32}$/i.test(cleaned);
      },
      { message: "Enter a valid email address or username" }
    ),
  role: z.string().trim().min(2, "Select a role").max(80),
  contribution_description: z.string().trim().min(5, "Describe their contribution").max(500),
});

export const reviewSchema = z.object({
  project_id: z.string().uuid(),
  review_type: z.enum(["technical", "community"]),
  overall_rating: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().min(15, "Share at least 15 characters of constructive feedback").max(3000),
  ratings: z
    .array(
      z.object({
        criterion: z.string().min(1).max(60),
        rating: z.coerce.number().int().min(1).max(5),
      })
    )
    .optional(),
});

export const commentSchema = z.object({
  project_id: z.string().uuid(),
  parent_id: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(2, "Comment cannot be empty").max(2000),
});

export const reportSchema = z.object({
  target_type: z.enum(["project", "profile", "review", "comment"]),
  target_id: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  is_active: z.boolean().default(true),
});

export const technologySchema = z.object({
  name: z.string().trim().min(1).max(60),
  slug: z.string().trim().min(1).max(60).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().max(60).optional().or(z.literal("")),
});
