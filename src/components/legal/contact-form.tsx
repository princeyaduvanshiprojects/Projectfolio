"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Loader2, Mail, Send } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { submitContactMessageAction, type ContactFormInput } from "@/lib/actions/contact";
import { SITE_CONTACT } from "@/lib/site-contact";

const INQUIRY_CATEGORIES: ContactFormInput["category"][] = [
  "General Support",
  "Bug Report",
  "Community Report",
  "Partnership / Institutional",
  "Privacy & Data Request",
  "Feature Feedback",
];

interface FieldErrors {
  full_name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function ContactForm() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [category, setCategory] = React.useState<ContactFormInput["category"]>("General Support");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  // Honeypot anti-spam trap (hidden from real users)
  const [website, setWebsite] = React.useState("");

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState(false);

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (fullName.trim().length < 2) next.full_name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (subject.trim().length < 3) next.subject = "Subject must be at least 3 characters.";
    if (message.trim().length < 15) {
      next.message = "Please include at least 15 characters in your message.";
    }
    return next;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);

    const fieldErrs = validate();
    setErrors(fieldErrs);
    if (Object.keys(fieldErrs).length > 0) return;

    setSubmitting(true);
    const res = await submitContactMessageAction({
      full_name: fullName.trim(),
      email: email.trim(),
      category,
      subject: subject.trim(),
      message: message.trim(),
      website,
    });
    setSubmitting(false);

    if (!res.ok) {
      setServerError(res.error || "Unable to submit your message right now.");
      return;
    }

    setSubmitted(true);
    setFullName("");
    setEmail("");
    setCategory("General Support");
    setSubject("");
    setMessage("");
    setWebsite("");
    setErrors({});
  }

  if (submitted) {
    return (
      <div className="rounded-xl border border-accent/30 bg-bg-card p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-semibold text-text-main">Message received</h2>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-text-muted">
            Thank you for reaching out to ProjectFolio. Your inquiry has been securely saved
            for review, and we will respond via email as soon as possible.
          </p>
        </div>
        <div className="pt-2">
          <Button variant="secondary" size="sm" onClick={() => setSubmitted(false)}>
            Send another message
          </Button>
        </div>
      </div>
    );
  }

  const mailtoHref = `mailto:${SITE_CONTACT.email}?subject=${encodeURIComponent(
    subject.trim() ? `[${category}] ${subject.trim()}` : `[${category}] Inquiry`
  )}&body=${encodeURIComponent(
    `Name: ${fullName}\nEmail: ${email}\n\n${message}`
  )}`;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-border-subtle bg-bg-card p-6 sm:p-8 space-y-5"
    >
      <div className="space-y-1 border-b border-border-subtle pb-4">
        <h2 className="text-lg font-semibold text-text-main">Send us a message</h2>
        <p className="text-sm text-text-muted">
          Choose the category that best matches your inquiry so we can route it quickly.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-error/35 bg-error/10 p-4 text-sm text-text-main space-y-2.5"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
            <p className="leading-relaxed text-text-main">{serverError}</p>
          </div>
          <a
            href={mailtoHref}
            className={buttonClasses("secondary", "sm", "inline-flex")}
          >
            <Mail className="h-3.5 w-3.5" />
            Open in Email App
          </a>
        </div>
      )}

      {/* Hidden honeypot spam field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="block text-sm font-medium text-text-main">
            Full name <span className="text-accent">*</span>
          </label>
          <Input
            id="contact-name"
            name="full_name"
            type="text"
            autoComplete="name"
            placeholder="Prince Yaduvanshi"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.full_name) setErrors((prev) => ({ ...prev, full_name: undefined }));
            }}
            aria-invalid={Boolean(errors.full_name)}
            aria-describedby={errors.full_name ? "contact-name-error" : undefined}
          />
          {errors.full_name && (
            <p id="contact-name-error" className="text-xs text-error">
              {errors.full_name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="block text-sm font-medium text-text-main">
            Email address <span className="text-accent">*</span>
          </label>
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@college.edu"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
          />
          {errors.email && (
            <p id="contact-email-error" className="text-xs text-error">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="contact-category" className="block text-sm font-medium text-text-main">
            Inquiry category <span className="text-accent">*</span>
          </label>
          <Select
            id="contact-category"
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ContactFormInput["category"])}
          >
            {INQUIRY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-subject" className="block text-sm font-medium text-text-main">
            Subject <span className="text-accent">*</span>
          </label>
          <Input
            id="contact-subject"
            name="subject"
            type="text"
            placeholder="Brief summary of your message"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
            }}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? "contact-subject-error" : undefined}
          />
          {errors.subject && (
            <p id="contact-subject-error" className="text-xs text-error">
              {errors.subject}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="contact-message" className="block text-sm font-medium text-text-main">
            Message <span className="text-accent">*</span>
          </label>
          <span className="font-mono text-[11px] tabular-nums text-text-subtle">
            {message.length} / 4000
          </span>
        </div>
        <Textarea
          id="contact-message"
          name="message"
          rows={6}
          maxLength={4000}
          placeholder="Tell us how we can help, including relevant project URLs if reporting an issue or bug..."
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
          }}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
        />
        {errors.message && (
          <p id="contact-message-error" className="text-xs text-error">
            {errors.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-text-subtle">
          Protected with spam filtering. Inquiries are visible only to ProjectFolio administrators.
        </p>
        <Button type="submit" size="md" disabled={submitting} className="sm:w-auto w-full px-6">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Send Message
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
