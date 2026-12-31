"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FaqItem {
  id: string;
  question: string;
  plainAnswer: string;
  answer: React.ReactNode;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-projectfolio",
    question: "What is ProjectFolio?",
    plainAnswer:
      "ProjectFolio is a dedicated project discovery, showcase, and contributor recognition platform where engineering students and technology enthusiasts publish real work, explore what others are building, and earn fair credit for their technical contributions.",
    answer: (
      <>
        ProjectFolio is a dedicated project discovery, showcase, and contributor recognition
        platform where engineering students and technology enthusiasts publish real work,
        explore what others are building, and earn fair credit for their technical
        contributions. Our motto is <strong>Build. Showcase. Get Discovered.</strong>
      </>
    ),
  },
  {
    id: "who-can-use",
    question: "Who can use ProjectFolio?",
    plainAnswer:
      "ProjectFolio is built for current and former students of engineering and technology programs—including B.Tech, B.E., M.Tech, M.E., Diploma, BCA, MCA, and B.Sc. CS/IT/Data Science/AI/Cybersecurity—as well as alumni and technology enthusiasts who follow our Community Guidelines.",
    answer: (
      <>
        ProjectFolio is built for current and former students of engineering and technology
        programs—including B.Tech, B.E., M.Tech, M.E., Diploma, BCA, MCA, and B.Sc. CS, IT,
        Data Science, AI, and Cybersecurity—as well as alumni and technology enthusiasts who
        follow our{" "}
        <Link href="/guidelines" className="font-medium text-accent hover:underline">
          Community Guidelines
        </Link>
        . You can sign up with an email address or Google OAuth.
      </>
    ),
  },
  {
    id: "project-types",
    question: "What types of projects can I showcase?",
    plainAnswer:
      "You can showcase academic, personal, hackathon, open-source, and research projects across Web Development, App Development, AI & Machine Learning, Data Science, Cybersecurity, IoT & Robotics, Electronics, Hardware, and other technical domains. GitHub links are optional, and you can upload photos, schematics, and demo videos.",
    answer: (
      <>
        You can showcase academic, personal, hackathon, open-source, and research builds across{" "}
        <Link href="/categories" className="font-medium text-accent hover:underline">
          all major technical categories
        </Link>
        —including Web Development, App Development, AI &amp; Machine Learning, Data Science,
        Cybersecurity, IoT &amp; Robotics, Electronics, and Hardware. Physical builds can
        include photos, schematics, and demo videos with no GitHub repository required.
      </>
    ),
  },
  {
    id: "how-to-showcase",
    question: "How can I showcase my project on ProjectFolio?",
    plainAnswer:
      "Sign in and open Dashboard -> New Project (or click Showcase Project in the top bar). Add your title, tagline, description, problem statement, solution, category, tech stack, status, cover image, optional gallery images or demo video, and any links like GitHub or a live demo. You can save as a draft or publish immediately.",
    answer: (
      <>
        Sign in and open{" "}
        <Link href="/dashboard/projects/new" className="font-medium text-accent hover:underline">
          Dashboard → New Project
        </Link>{" "}
        (or click <strong>Showcase Project</strong> in the navigation bar). Add your title,
        description, category, tech stack, status, cover image, optional gallery screenshots or
        demo video, and links like GitHub or a live demo. You can save a draft or publish
        whenever you&apos;re ready.
      </>
    ),
  },
  {
    id: "team-projects",
    question: "Can I showcase a team project and credit contributors?",
    plainAnswer:
      "Yes. ProjectFolio supports both solo and team builds. Invite teammates by username or email and assign their exact role (such as Frontend Developer, ML Engineer, or Hardware Engineer). Pending invitations stay private and appear on both the project page and each teammate's profile once accepted.",
    answer: (
      <>
        Yes. Invite teammates by username or email and assign their exact role—such as{" "}
        <em>Frontend Developer</em>, <em>ML Engineer</em>, <em>Hardware Engineer</em>, or{" "}
        <em>UI/UX Designer</em>. Pending invitations stay private, and verified roles appear on
        both the project page and each teammate&apos;s public profile once accepted.
      </>
    ),
  },
  {
    id: "who-owns-projects",
    question: "Who owns the projects showcased on ProjectFolio?",
    plainAnswer:
      "You retain full ownership of your original projects, write-ups, screenshots, videos, and links. By publishing publicly, you only grant ProjectFolio permission to host and display that content to operate the platform, as explained in our Terms & Conditions.",
    answer: (
      <>
        You retain full ownership of the original projects, descriptions, screenshots, videos,
        and code links you publish. Publishing publicly grants ProjectFolio only the limited
        display permission needed to host and showcase your work. See our{" "}
        <Link href="/terms" className="font-medium text-accent hover:underline">
          Terms &amp; Conditions
        </Link>{" "}
        for full details.
      </>
    ),
  },
  {
    id: "is-it-free",
    question: "Is ProjectFolio free to use?",
    plainAnswer:
      "Yes. ProjectFolio is currently free to use—there are no paid plans, subscriptions, or paywalls required to browse, publish projects, invite contributors, or build your public portfolio.",
    answer: (
      <>
        Yes. ProjectFolio is currently <strong>free to use</strong>—there are no paid plans,
        subscriptions, or paywalls required to explore projects, publish your work, invite
        contributors, or maintain your public portfolio.
      </>
    ),
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.plainAnswer,
    },
  })),
};

export function FaqSection() {
  const [openId, setOpenId] = React.useState<string | null>(FAQ_ITEMS[0].id);
  const [inView, setInView] = React.useState(false);
  const sectionRef = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const t = setTimeout(() => setInView(true), 0);
      return () => clearTimeout(t);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function handleToggle(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-labelledby="faq-heading"
      className="relative z-10 border-t border-border-subtle bg-bg-main"
    >
      {/* Structured Data for visible FAQs */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(FAQ_JSON_LD).replace(/</g, "\\u003c"),
        }}
      />

      <div
        className={cn(
          "mx-auto max-w-[940px] px-4 py-20 sm:px-6 lg:px-8 lg:py-24 transition-all duration-700 ease-out",
          inView ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
        )}
      >
        {/* Editorial Section Header */}
        <header className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-accent">
            FREQUENTLY ASKED QUESTIONS
          </p>
          <h2
            id="faq-heading"
            className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] text-text-main sm:text-4xl lg:text-[40px] lg:leading-[1.12]"
          >
            Questions? We&apos;ve got answers.
          </h2>
          <p className="mt-3.5 text-pretty text-[15px] leading-relaxed text-text-muted sm:text-base">
            Everything you need to know about discovering, showcasing, and collaborating on
            engineering projects with ProjectFolio.
          </p>
        </header>

        {/* Clean Editorial Accordion */}
        <div className="mt-12 divide-y divide-border-subtle border-y border-border-subtle">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            const buttonId = `faq-btn-${item.id}`;
            const panelId = `faq-panel-${item.id}`;

            return (
              <div key={item.id}>
                <h3 className="m-0">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggle(item.id)}
                    className="group flex w-full items-center justify-between gap-6 py-5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset"
                  >
                    <span
                      className={cn(
                        "text-[15px] font-medium leading-snug sm:text-[16px] transition-colors",
                        isOpen
                          ? "text-text-main"
                          : "text-text-main/90 group-hover:text-accent"
                      )}
                    >
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border transition-all duration-200",
                        isOpen
                          ? "border-accent/40 bg-accent/10 text-accent"
                          : "border-border-subtle text-text-muted group-hover:border-border-main group-hover:text-text-main"
                      )}
                    >
                      <Plus
                        className={cn(
                          "h-4 w-4 transition-transform duration-200 ease-out",
                          isOpen && "rotate-45"
                        )}
                      />
                    </span>
                  </button>
                </h3>

                {/* Smooth zero-jitter CSS grid height + opacity transition */}
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="pb-5 pr-4 text-[14.5px] leading-[1.72] text-text-muted sm:pr-12">
                      {item.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimal Support CTA */}
        <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-xl border border-border-subtle bg-bg-card px-6 py-6 sm:flex-row sm:items-center sm:px-8 sm:py-7">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold tracking-tight text-text-main">
              Still have questions?
            </h3>
            <p className="text-sm text-text-muted">
              We&apos;re here to help you make the most of ProjectFolio.
            </p>
          </div>
          <Link href="/contact" className={buttonClasses("primary", "md", "shrink-0 px-5")}>
            Contact Us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
