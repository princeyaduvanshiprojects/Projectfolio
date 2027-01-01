import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata = { title: "About ProjectFolio" };

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-8">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-accent-sky">About</p>
          <h1 className="text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
            Projects should speak louder than profiles.
          </h1>
          <p className="text-base text-text-muted leading-relaxed">
            ProjectFolio is an independent project showcase, discovery, and contributor recognition ecosystem built for builders, engineers, and technology creators.
          </p>
        </div>

        <div className="space-y-6 rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8 text-sm text-text-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-text-main">Why we built it</h2>
            <p>
              Creators and builders ship meaningful systems every week — yet most projects remain scattered across repositories, slide decks, and Drive folders. Team contributors often go uncredited, and strong builds rarely reach a wider audience.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-text-main">Who it is for</h2>
            <p>
              Independent developers, engineers, students, designers, researchers, and technology enthusiasts across software, AI, hardware, and open-source projects.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-text-main">Our monetization principle</h2>
            <p>
              Essential project publishing, discovery, contributor recognition, reviews, and community discussion remain free for builders.
            </p>
          </section>
        </div>

        <div className="flex gap-3">
          <Link href="/explore" className={buttonClasses("primary", "md")}>Explore Projects</Link>
          <Link href="/signup" className={buttonClasses("outline", "md")}>Join ProjectFolio</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
