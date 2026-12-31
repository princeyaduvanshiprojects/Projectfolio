import Link from "next/link";
import { Logo } from "./logo";
import { SITE_CONTACT } from "@/lib/site-contact";

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="5" fill="#0A66C2" />
      <path
        fill="#FFFFFF"
        d="M7.65 9.6H5.1v7.8h2.55V9.6ZM6.38 8.53a1.48 1.48 0 1 0 0-2.96 1.48 1.48 0 0 0 0 2.96ZM19 17.4v-4.27c0-2.29-1.22-3.36-2.85-3.36-1.31 0-1.9.72-2.23 1.23v-1.05H11.4c.03.72 0 7.45 0 7.45h2.52v-4.16c0-.22.02-.44.08-.6.18-.44.58-.9 1.26-.9.89 0 1.25.68 1.25 1.67v3.99H19Z"
      />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="pf-ig-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#FDF497" />
          <stop offset="5%" stopColor="#FDF497" />
          <stop offset="45%" stopColor="#FD5949" />
          <stop offset="60%" stopColor="#D6249F" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="24" height="24" rx="6" fill="url(#pf-ig-grad)" />
      <rect
        x="5.2"
        y="5.2"
        width="13.6"
        height="13.6"
        rx="4"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.7"
      />
      <circle
        cx="12"
        cy="12"
        r="3.2"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.7"
      />
      <circle cx="15.8" cy="8.2" r="0.95" fill="#FFFFFF" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" fill="#25D366" />
      <path
        fill="#FFFFFF"
        d="M12.04 4.8a7.17 7.17 0 0 0-6.2 10.77L4.8 19.2l3.73-.98a7.18 7.18 0 0 0 3.51.9h.01a7.17 7.17 0 0 0-.01-14.32Zm0 13.08a5.9 5.9 0 0 1-3.01-.82l-.22-.13-2.21.58.59-2.16-.14-.22a5.88 5.88 0 1 1 5 2.75Zm3.23-4.41c-.18-.09-1.05-.52-1.21-.58-.16-.06-.28-.09-.4.09-.12.18-.46.58-.56.7-.1.12-.21.13-.39.04a4.85 4.85 0 0 1-1.43-.88 5.36 5.36 0 0 1-.99-1.23c-.1-.18-.01-.27.08-.36.08-.08.18-.21.27-.31.09-.1.12-.18.18-.3.06-.12.03-.22-.01-.31-.05-.09-.4-.96-.55-1.31-.14-.35-.29-.3-.4-.3h-.34a.65.65 0 0 0-.47.22 1.98 1.98 0 0 0-.62 1.47c0 .87.63 1.71.72 1.83.09.12 1.24 1.89 3 2.65.42.18.75.29 1 .37.42.13.8.11 1.1.07.34-.05 1.05-.43 1.2-.85.15-.42.15-.77.1-.85-.04-.07-.16-.12-.34-.21Z"
      />
    </svg>
  );
}

function EmailAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" fill="#FFFFFF" />
      <path
        fill="#4285F4"
        d="M5.4 17.2h2.2v-5.6L4.5 9.3v7a.9.9 0 0 0 .9.9Z"
      />
      <path
        fill="#34A853"
        d="M16.4 17.2h2.2a.9.9 0 0 0 .9-.9v-7l-3.1 2.3v5.6Z"
      />
      <path
        fill="#FBBC04"
        d="M16.4 7.7v3.9l3.1-2.3V8.2a1.45 1.45 0 0 0-2.32-1.16l-.78.66Z"
      />
      <path
        fill="#EA4335"
        d="M7.6 11.6V7.7L12 11l4.4-3.3v3.9L12 14.9l-4.4-3.3Z"
      />
      <path
        fill="#C5221F"
        d="M4.5 8.2v1.1l3.1 2.3V7.7l-.78-.66A1.45 1.45 0 0 0 4.5 8.2Z"
      />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border-subtle bg-bg-secondary/60">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Logo size="lg" />
            <p className="max-w-sm text-sm text-text-muted leading-relaxed">
              Build. Showcase. Get Discovered. A dedicated project discovery and
              contributor recognition ecosystem for engineering and technology students.
            </p>
            <div className="flex items-center gap-3">
              <a
                href={SITE_CONTACT.linkedinUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                title="ProjectFolio on LinkedIn"
                className="inline-flex h-8 w-8 overflow-hidden rounded-lg transition-transform duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary"
              >
                <LinkedInIcon className="h-full w-full" />
              </a>
              <a
                href={SITE_CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                title="ProjectFolio on Instagram"
                className="inline-flex h-8 w-8 overflow-hidden rounded-lg transition-transform duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary"
              >
                <InstagramIcon className="h-full w-full" />
              </a>
              <a
                href={SITE_CONTACT.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                title={`WhatsApp: ${SITE_CONTACT.phoneDisplay}`}
                className="inline-flex h-8 w-8 overflow-hidden rounded-lg transition-transform duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary"
              >
                <WhatsAppIcon className="h-full w-full" />
              </a>
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                aria-label="Email"
                title={SITE_CONTACT.email}
                className="inline-flex h-8 w-8 overflow-hidden rounded-lg ring-1 ring-border-main/60 transition-transform duration-150 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-secondary"
              >
                <EmailAppIcon className="h-full w-full" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-text-main">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-text-muted">
              <li>
                <Link href="/explore" className="hover:text-text-main transition-colors">
                  Explore Projects
                </Link>
              </li>
              <li>
                <Link href="/trending" className="hover:text-text-main transition-colors">
                  Trending Projects
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-text-main transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-text-main transition-colors">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-text-main transition-colors">
                  About ProjectFolio
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-text-main">Community &amp; Legal</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-text-muted">
              <li>
                <Link href="/guidelines" className="hover:text-text-main transition-colors">
                  Community Guidelines
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-text-main transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-text-main transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-text-main transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border-subtle pt-6 text-xs text-text-subtle sm:flex-row">
          <p>© {new Date().getFullYear()} ProjectFolio. Built for engineering and technology students.</p>
          <p>Projects speak louder than profiles.</p>
        </div>
      </div>
    </footer>
  );
}
