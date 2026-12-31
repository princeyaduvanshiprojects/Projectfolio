import Link from "next/link";
import { Logo } from "./logo";
import { Mail } from "lucide-react";

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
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
            <div className="flex items-center gap-3 text-text-muted">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:border-accent/50 hover:text-text-main transition-colors"
              >
                <LinkedInIcon className="h-4 w-4" />
              </a>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:border-accent/50 hover:text-text-main transition-colors"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="https://whatsapp.com"
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:border-accent/50 hover:text-text-main transition-colors"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
              <Link
                href="/contact"
                aria-label="Email"
                title="Email"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:border-accent/50 hover:text-text-main transition-colors"
              >
                <Mail className="h-4 w-4" />
              </Link>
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
