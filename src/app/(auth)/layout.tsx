import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import Link from "next/link";
import { ArrowLeft, Award, Compass, ShieldCheck } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-bg-main">
      <div className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-border-subtle bg-bg-secondary p-10">
        <div className="flex items-center justify-between">
          <Logo />
          <ThemeToggle />
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent-sky">
              For Engineering &amp; Tech Students
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-text-main leading-tight">
              Projects speak louder than profiles.
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">
              Publish academic builds, hackathon winners, and hardware prototypes
              with structured documentation, verified contributor credit, and peer technical reviews.
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                icon: Compass,
                title: "Get discovered beyond your campus",
                desc: "Surface builds by category, tech stack, and project type — not popularity alone.",
              },
              {
                icon: Award,
                title: "Accurate contributor recognition",
                desc: "Invite teammates with specific roles; credit only becomes public after acceptance.",
              },
              {
                icon: ShieldCheck,
                title: "No GitHub URL required",
                desc: "Showcase electronics, research, UI/UX prototypes, and closed-source builds freely.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-border-subtle bg-bg-card/70 p-4"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                  <item.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-text-main">{item.title}</p>
                  <p className="mt-0.5 text-xs text-text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-text-subtle">
          © {new Date().getFullYear()} ProjectFolio — Build. Showcase. Get Discovered.
        </p>
      </div>

      <main className="lg:col-span-7 flex flex-col min-h-screen">
        <div className="flex items-center justify-between p-4 sm:p-6 lg:justify-end">
          <div className="flex items-center gap-3 lg:hidden">
            <Logo />
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-text-muted hover:bg-surface-hover hover:text-text-main transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <div className="lg:hidden">
              <ThemeToggle />
            </div>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
