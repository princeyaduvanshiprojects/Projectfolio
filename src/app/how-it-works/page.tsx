import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata = { title: "How It Works" };

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 space-y-10">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-widest text-accent-sky">Guide</p>
          <h1 className="text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
            How ProjectFolio Works
          </h1>
          <p className="text-base text-text-muted">
            From your first prototype to verified team recognition and technical reviews.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            { n: "1", t: "Create your student profile", d: "Sign up with any personal or institutional email, then declare your engineering/tech program, institution, and skills." },
            { n: "2", t: "Document your project", d: "Write the problem statement, solution, how it works, stack, and gallery images. GitHub repositories are optional." },
            { n: "3", t: "Invite contributors", d: "Tag teammates by username or email with their exact role. Public attribution activates only after they accept." },
            { n: "4", t: "Gather structured reviews", d: "Peers leave separate Technical (code, architecture, docs) and Community (innovation, UX, usefulness) evaluations." },
          ].map((s) => (
            <div key={s.n} className="rounded-xl border border-border-main bg-bg-card p-6 space-y-2">
              <span className="font-mono text-xs font-semibold text-accent">STEP {s.n}</span>
              <h2 className="text-lg font-semibold text-text-main">{s.t}</h2>
              <p className="text-sm text-text-muted leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-border-main bg-bg-card p-6 space-y-3">
          <h2 className="text-lg font-semibold text-text-main">Supabase Setup (For Self-Hosting / Local Dev)</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-text-muted">
            <li>Create a Supabase project and copy your Project URL and anon key into <code className="font-mono text-text-main">.env.local</code>.</li>
            <li>Run <code className="font-mono text-text-main">supabase/migrations/0001_initial_schema.sql</code>, <code className="font-mono text-text-main">0002_rls_policies.sql</code>, and <code className="font-mono text-text-main">0003_storage_buckets.sql</code> in the SQL Editor.</li>
            <li>Run <code className="font-mono text-text-main">supabase/seed.sql</code> to populate categories, technologies, and eligible academic programs.</li>
            <li>Restart the Next.js server — live Auth, PostgreSQL, Storage, and RLS activate automatically.</li>
          </ol>
        </section>

        <Link href="/signup" className={buttonClasses("primary", "md")}>Get Started Free</Link>
      </main>
      <Footer />
    </div>
  );
}
