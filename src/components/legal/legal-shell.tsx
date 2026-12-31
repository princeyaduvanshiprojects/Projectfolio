import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  CalendarDays,
  ChevronRight,
  FileText,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buttonClasses } from "@/components/ui/button";
import { SITE_CONTACT } from "@/lib/site-contact";
import { LegalToc, type TocItem } from "./legal-toc";

export type LegalPageKey = "guidelines" | "privacy" | "terms" | "contact";

interface LegalPageInfo {
  key: LegalPageKey;
  href: string;
  label: string;
  description: string;
  icon: typeof ShieldCheck;
}

const ALL_LEGAL_PAGES: LegalPageInfo[] = [
  {
    key: "guidelines",
    href: "/guidelines",
    label: "Community Guidelines",
    description: "Standards for authentic submissions, credit, and respectful peer collaboration.",
    icon: BookOpenCheck,
  },
  {
    key: "privacy",
    href: "/privacy",
    label: "Privacy Policy",
    description: "How ProjectFolio handles account credentials, project data, cookies, and deletion.",
    icon: ShieldCheck,
  },
  {
    key: "terms",
    href: "/terms",
    label: "Terms & Conditions",
    description: "Your rights, ownership, acceptable use, and platform responsibilities.",
    icon: FileText,
  },
  {
    key: "contact",
    href: "/contact",
    label: "Contact & Support",
    description: "Reach our team for support, partnerships, feedback, or moderation appeals.",
    icon: Mail,
  },
];

interface LegalPageHeroProps {
  currentPage: LegalPageKey;
  eyebrow: string;
  title: string;
  description: string;
  showLastUpdated?: boolean;
  lastUpdated?: string;
}

export function LegalPageShell({
  currentPage,
  eyebrow,
  title,
  description,
  showLastUpdated = true,
  lastUpdated = SITE_CONTACT.lastUpdated,
  tocItems,
  showContactCta = true,
  children,
}: LegalPageHeroProps & {
  tocItems?: TocItem[];
  showContactCta?: boolean;
  children: React.ReactNode;
}) {
  const currentMeta = ALL_LEGAL_PAGES.find((p) => p.key === currentPage);
  const relatedPages = ALL_LEGAL_PAGES.filter((p) => p.key !== currentPage);

  return (
    <div className="min-h-screen flex flex-col bg-bg-main">
      <Navbar />

      <main className="flex-1">
        {/* Clean Editorial Header */}
        <section className="border-b border-border-subtle bg-bg-secondary/40">
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-16 lg:pt-12">
            {/* Breadcrumb Navigation */}
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                <li>
                  <Link href="/" className="hover:text-text-main transition-colors">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="h-3.5 w-3.5 text-text-subtle" />
                </li>
                <li className="text-text-subtle">Trust &amp; Legal</li>
                <li aria-hidden="true">
                  <ChevronRight className="h-3.5 w-3.5 text-text-subtle" />
                </li>
                <li aria-current="page" className="font-medium text-text-main">
                  {currentMeta?.label}
                </li>
              </ol>
            </nav>

            <div className="max-w-3xl space-y-4">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-accent">
                {eyebrow}
              </p>
              <h1 className="text-balance text-3xl font-bold tracking-[-0.03em] text-text-main sm:text-4xl lg:text-[46px] lg:leading-[1.1]">
                {title}
              </h1>
              <p className="text-pretty text-base leading-relaxed text-text-muted sm:text-[17px]">
                {description}
              </p>

              {showLastUpdated && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-text-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-accent" />
                    Last updated: <strong className="font-medium text-text-muted">{lastUpdated}</strong>
                  </span>
                  <span className="hidden sm:inline text-border-main" aria-hidden="true">
                    |
                  </span>
                  <span>Applies to projectfolio.store</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Main Content Area (with optional sticky TOC) */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          {tocItems && tocItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14">
              <LegalToc items={tocItems} />
              <article className="min-w-0 max-w-[760px] space-y-12">{children}</article>
            </div>
          ) : (
            children
          )}
        </section>

        {/* Related Trust & Legal Pages */}
        <section className="border-t border-border-subtle bg-bg-secondary/25">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-text-main">
                  Related Documentation
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Explore our other policies and ways to reach the ProjectFolio team.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {relatedPages.map((page) => (
                <Link
                  key={page.key}
                  href={page.href}
                  className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-bg-card p-5 transition-colors hover:border-accent/50"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <page.icon className="h-4.5 w-4.5 text-accent" />
                      <ArrowUpRight className="h-4 w-4 text-text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </div>
                    <h3 className="text-sm font-semibold text-text-main">
                      {page.label}
                    </h3>
                    <p className="text-xs leading-relaxed text-text-muted">
                      {page.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {showContactCta && (
              <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-xl border border-border-main bg-bg-card p-6 sm:flex-row sm:items-center sm:p-7">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-text-main">
                    Have a question or need to report an issue?
                  </h3>
                  <p className="text-sm text-text-muted">
                    Our team reviews moderation reports, privacy requests, and feedback directly.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3">
                  <Link href="/contact" className={buttonClasses("primary", "sm")}>
                    Contact Support
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export function LegalSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-4 border-b border-border-subtle pb-10 last:border-b-0 last:pb-0">
      <h2 className="flex items-baseline gap-3 text-xl font-semibold tracking-[-0.02em] text-text-main sm:text-[22px]">
        {number && (
          <span className="font-mono text-sm font-medium tabular-nums text-accent">
            {number}
          </span>
        )}
        <span>{title}</span>
      </h2>
      <div className="space-y-3.5 text-[15px] leading-[1.72] text-text-muted [&_strong]:font-semibold [&_strong]:text-text-main [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_li]:pl-1 [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline">
        {children}
      </div>
    </section>
  );
}
