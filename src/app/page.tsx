import Link from "next/link";
import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  Database,
  FlaskConical,
  FolderGit2,
  Globe,
  Layers,
  MessageSquareText,
  Rocket,
  Shield,
  Smartphone,
  Sparkles,
  Users,
  Wifi,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ProjectCard } from "@/components/projects/project-card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/feedback";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUserAndProfile } from "@/lib/queries/session";
import { getCategories, getFeaturedProjects } from "@/lib/queries/projects";
import { getFeaturedCreators } from "@/lib/queries/profiles";

const CATEGORY_ICONS: Record<string, typeof Brain> = {
  "ai-machine-learning": Brain,
  "web-development": Globe,
  "app-development": Smartphone,
  "data-science": Database,
  cybersecurity: Shield,
  "iot-robotics": Wifi,
  electronics: Cpu,
  "research-innovation": FlaskConical,
  "other-technical-domains": Layers,
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ userId }, categories, featuredProjects, creators] = await Promise.all([
    getCurrentUserAndProfile(),
    getCategories(),
    getFeaturedProjects(6),
    getFeaturedCreators(4),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-bg-main">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative border-b border-border-subtle bg-bg-secondary/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6 space-y-6">
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-accent-sky">
                  Build · Showcase · Get Discovered
                </p>
                <h1 className="text-4xl font-bold tracking-tight text-text-main sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
                  Your Projects Deserve to Be Discovered.
                </h1>
                <p className="max-w-xl text-base text-text-muted leading-relaxed sm:text-lg">
                  A dedicated space for engineering and technology students to
                  showcase their work, get recognized for every team contribution,
                  and connect with fellow builders.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href="/explore" className={buttonClasses("primary", "lg")}>
                    Explore Projects
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={userId ? "/dashboard/projects/new" : "/signup"}
                    className={buttonClasses("secondary", "lg")}
                  >
                    Showcase Your Project
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-text-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    GitHub never required
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    Verified contributor credit
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    Free for students
                  </span>
                </div>
              </div>

              {/* Hero Visual Showcase */}
              <div className="lg:col-span-6 grid grid-cols-2 gap-4">
                <div className="col-span-2 overflow-hidden rounded-2xl border border-border-main bg-bg-card shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/pulmo-ai.jpg"
                    alt="AI medical imaging project interface showcase"
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-border-main bg-bg-card shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/iot-campus.jpg"
                    alt="ESP32 IoT hardware prototype showcase"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                <div className="overflow-hidden rounded-xl border border-border-main bg-bg-card shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/robotics-rover.jpg"
                    alt="Autonomous robotics rover prototype showcase"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Projects Section (100% live Supabase data) */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-text-main sm:text-3xl">
                Featured Projects
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Standout academic, hackathon, research, hardware, and open-source builds published by students.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
            >
              View all projects
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {featuredProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  isAuthenticated={Boolean(userId)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={FolderGit2}
              title="No published projects yet"
              description="Be the first engineering or technology student to publish a project on ProjectFolio — no GitHub repository required."
              action={
                <Link
                  href={userId ? "/dashboard/projects/new" : "/signup"}
                  className={buttonClasses("primary", "sm")}
                >
                  Showcase the First Project
                </Link>
              }
            />
          )}
        </section>

        {/* How It Works */}
        <section className="border-y border-border-subtle bg-bg-secondary/50">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-text-main sm:text-3xl">
                How It Works
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Give every semester build, competition submission, and prototype a permanent home.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  title: "Build",
                  desc: "Work on academic projects, hackathon prototypes, hardware systems, or personal experiments.",
                  icon: Cpu,
                },
                {
                  step: "02",
                  title: "Showcase",
                  desc: "Publish with problem statements, architecture notes, screenshots, demo videos, and optional links.",
                  icon: Rocket,
                },
                {
                  step: "03",
                  title: "Get Recognized",
                  desc: "Invite teammates to verify roles and earn peer technical & community reviews.",
                  icon: Award,
                },
                {
                  step: "04",
                  title: "Discover and Connect",
                  desc: "Explore builds across domains, bookmark references, and follow talented student creators.",
                  icon: Compass,
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-border-main bg-bg-card p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/15 text-accent">
                      <item.icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-text-subtle">{item.step}</span>
                  </div>
                  <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                  <p className="text-sm text-text-muted leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Explore Categories (live Supabase categories) */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-text-main sm:text-3xl">
                Explore Categories
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                From machine learning and full-stack engineering to robotics, IoT, and electronics.
              </p>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover"
            >
              All categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {categories.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat.slug] || Layers;
                return (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group flex items-start gap-4 rounded-xl border border-border-main bg-bg-card p-5 transition-colors hover:border-accent/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-accent-sky group-hover:bg-accent/15 group-hover:text-accent transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-text-main group-hover:text-accent transition-colors">
                        {cat.name}
                      </h3>
                      <p className="mt-1 text-xs text-text-muted line-clamp-2">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={Layers}
              title="Categories not seeded yet"
              description="Run supabase/seed.sql in your Supabase SQL Editor to populate the 9 engineering domains."
            />
          )}
        </section>

        {/* Why ProjectFolio? */}
        <section className="border-y border-border-subtle bg-bg-secondary/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-text-main sm:text-3xl">
                Why ProjectFolio?
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Traditional portfolios center on individuals. ProjectFolio puts real work,
                verified teamwork, and constructive technical feedback first.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[
                {
                  icon: Sparkles,
                  title: "Visibility beyond your classroom",
                  desc: "Ensure semester projects, hackathons, and research work remain discoverable instead of disappearing inside folders.",
                },
                {
                  icon: Users,
                  title: "Verified contributor recognition",
                  desc: "Owners invite teammates with exact roles and descriptions. Credit becomes public only after the contributor accepts.",
                },
                {
                  icon: MessageSquareText,
                  title: "Separate technical & community reviews",
                  desc: "Evaluate architecture, performance, and documentation independently from innovation, UX, and problem solving.",
                },
                {
                  icon: Layers,
                  title: "Built for every engineering discipline",
                  desc: "Publish web apps, research papers, IoT boards, demo videos, or hardware prototypes — with or without a public GitHub repo.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-xl border border-border-main bg-bg-card p-6"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                    <p className="mt-1 text-sm text-text-muted leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Student Creators (live Supabase profiles) */}
        {creators.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-text-main sm:text-3xl">
                Featured Student Creators
              </h2>
              <p className="mt-1.5 text-sm text-text-muted">
                Meet engineering and technology students actively building on ProjectFolio.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {creators.map((creator) => (
                <Link
                  key={creator.id}
                  href={`/u/${creator.username}`}
                  className="rounded-xl border border-border-main bg-bg-card p-5 space-y-3 hover:border-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={creator.avatar_url} name={creator.full_name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-text-main">
                        {creator.full_name}
                      </p>
                      <p className="truncate text-xs text-text-subtle">
                        @{creator.username}
                      </p>
                    </div>
                  </div>
                  {creator.headline && (
                    <p className="text-xs text-text-muted line-clamp-2">{creator.headline}</p>
                  )}
                  <p className="text-xs text-accent-sky truncate">
                    {[creator.education, creator.institution].filter(Boolean).join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Final CTA */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border-main bg-bg-card p-8 text-center sm:p-14 space-y-5">
            <h2 className="mx-auto max-w-2xl text-2xl font-bold tracking-tight text-text-main sm:text-4xl">
              Have something you&apos;ve built? Give it a place to be discovered.
            </h2>
            <p className="mx-auto max-w-xl text-sm text-text-muted sm:text-base">
              Essential project publishing, discovery, and contributor recognition are always free for engineering and technology students.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href={userId ? "/dashboard/projects/new" : "/signup"}
                className={buttonClasses("primary", "lg")}
              >
                Join ProjectFolio
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/explore" className={buttonClasses("outline", "lg")}>
                Explore Projects
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
