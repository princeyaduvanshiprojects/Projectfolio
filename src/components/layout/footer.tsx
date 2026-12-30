import Link from "next/link";
import { Logo } from "./logo";
import { Code2, Globe, Mail } from "lucide-react";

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
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:text-text-main transition-colors"
              >
                <Code2 className="h-4 w-4" />
              </a>
              <Link
                href="/explore"
                aria-label="Explore"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:text-text-main transition-colors"
              >
                <Globe className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                aria-label="Contact"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-main bg-bg-card hover:text-text-main transition-colors"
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
