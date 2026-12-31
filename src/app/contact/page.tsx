import Link from "next/link";
import {
  ArrowUpRight,
  Flag,
  Handshake,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { LegalPageShell } from "@/components/legal/legal-shell";
import { ContactForm } from "@/components/legal/contact-form";
import { SITE_CONTACT } from "@/lib/site-contact";

export const metadata = {
  title: "Contact",
  description:
    "Get in touch with ProjectFolio for general support, bug reports, institutional partnerships, or community moderation inquiries.",
  alternates: { canonical: "/contact" },
};

const INQUIRY_CHANNELS = [
  {
    icon: LifeBuoy,
    title: "Support & Feedback",
    text: "Help with account access, contributor invitations, project publishing, or feature suggestions.",
  },
  {
    icon: Handshake,
    title: "Partnerships & Campuses",
    text: "Collaborate on college showcases, hackathons, engineering clubs, or institutional spotlights.",
  },
  {
    icon: Flag,
    title: "Community Reports",
    text: "Flag plagiarized work, safety risks, or guideline violations via the in-app Report tool or the form here.",
  },
];

export default function ContactPage() {
  return (
    <LegalPageShell
      currentPage="contact"
      eyebrow="Contact & Support"
      title="Let's Build Something Together."
      description="Have a question, need support, want to report an issue, or interested in collaborating with ProjectFolio? We'd love to hear from you."
      showLastUpdated={false}
      showContactCta={false}
    >
      <div className="space-y-12">
        {/* Main 2-Column Contact Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Working Contact Form */}
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          {/* Right: Direct Contact Details & Active Social Channels */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="rounded-xl border border-border-subtle bg-bg-card p-6 space-y-5">
              <div className="space-y-1 border-b border-border-subtle pb-4">
                <h2 className="text-base font-semibold text-text-main">Direct Contact</h2>
                <p className="text-xs text-text-muted">
                  Prefer reaching out directly? Use any of our official channels below.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <a
                  href={`mailto:${SITE_CONTACT.email}`}
                  className="group flex items-start gap-3.5 rounded-lg p-2 -mx-2 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-accent">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-text-subtle">Email</p>
                    <p className="truncate font-medium text-text-main group-hover:text-accent transition-colors">
                      {SITE_CONTACT.email}
                    </p>
                  </div>
                </a>

                <a
                  href={SITE_CONTACT.phoneHref}
                  className="group flex items-start gap-3.5 rounded-lg p-2 -mx-2 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-accent">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-text-subtle">Phone</p>
                    <p className="font-medium tabular-nums text-text-main group-hover:text-accent transition-colors">
                      {SITE_CONTACT.phoneDisplay}
                    </p>
                  </div>
                </a>

                <a
                  href={SITE_CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start gap-3.5 rounded-lg p-2 -mx-2 transition-colors hover:bg-surface-hover"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-accent">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-text-subtle">WhatsApp</p>
                    <p className="inline-flex items-center gap-1 font-medium text-text-main group-hover:text-accent transition-colors">
                      Chat with ProjectFolio
                      <ArrowUpRight className="h-3.5 w-3.5 text-text-subtle" />
                    </p>
                  </div>
                </a>

                <div className="flex items-start gap-3.5 px-2 -mx-2 pt-1">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-secondary text-accent">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-text-subtle">Location</p>
                    <p className="text-sm leading-relaxed text-text-main">
                      {SITE_CONTACT.location}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Social Media Platforms */}
            <div className="rounded-xl border border-border-subtle bg-bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-text-main">Follow ProjectFolio</h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                <a
                  href={SITE_CONTACT.linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary/60 px-4 py-3 text-sm font-medium text-text-main transition-colors hover:border-accent/50"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 rounded">
                      <rect width="24" height="24" rx="5" fill="#0A66C2" />
                      <path
                        fill="#FFFFFF"
                        d="M7.65 9.6H5.1v7.8h2.55V9.6ZM6.38 8.53a1.48 1.48 0 1 0 0-2.96 1.48 1.48 0 0 0 0 2.96ZM19 17.4v-4.27c0-2.29-1.22-3.36-2.85-3.36-1.31 0-1.9.72-2.23 1.23v-1.05H11.4c.03.72 0 7.45 0 7.45h2.52v-4.16c0-.22.02-.44.08-.6.18-.44.58-.9 1.26-.9.89 0 1.25.68 1.25 1.67v3.99H19Z"
                      />
                    </svg>
                    LinkedIn
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-text-subtle group-hover:text-accent transition-colors" />
                </a>

                <a
                  href={SITE_CONTACT.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-lg border border-border-subtle bg-bg-secondary/60 px-4 py-3 text-sm font-medium text-text-main transition-colors hover:border-accent/50"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 rounded">
                      <defs>
                        <radialGradient id="pf-contact-ig-grad" cx="30%" cy="107%" r="150%">
                          <stop offset="0%" stopColor="#FDF497" />
                          <stop offset="45%" stopColor="#FD5949" />
                          <stop offset="60%" stopColor="#D6249F" />
                          <stop offset="90%" stopColor="#285AEB" />
                        </radialGradient>
                      </defs>
                      <rect width="24" height="24" rx="6" fill="url(#pf-contact-ig-grad)" />
                      <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
                      <circle cx="12" cy="12" r="3.2" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
                      <circle cx="15.8" cy="8.2" r="0.95" fill="#FFFFFF" />
                    </svg>
                    Instagram
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-text-subtle group-hover:text-accent transition-colors" />
                </a>
              </div>
            </div>
          </aside>
        </div>

        {/* Inquiry Categories Row */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-text-main">How can we help?</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {INQUIRY_CHANNELS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-2"
              >
                <item.icon className="h-4.5 w-4.5 text-accent" />
                <h3 className="text-sm font-semibold text-text-main">{item.title}</h3>
                <p className="text-xs leading-relaxed text-text-muted">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-text-subtle">
            For urgent safety or plagiarism reports on live content, signed-in members can also
            use the <strong>Report</strong> button directly on any project, review, or comment.
            See our <Link href="/guidelines" className="text-accent hover:underline">Community Guidelines</Link>{" "}
            for details.
          </p>
        </section>
      </div>
    </LegalPageShell>
  );
}
