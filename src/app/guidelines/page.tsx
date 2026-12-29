import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export const metadata = { title: "Community Guidelines" };

export default function GuidelinesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-text-main">Community Guidelines</h1>
        <div className="rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8 space-y-5 text-sm text-text-muted leading-relaxed">
          <p><strong className="text-text-main">1. Publish original or properly credited work.</strong> Never claim another student&apos;s project or code as your own. Always credit teammates through the contributor invitation system.</p>
          <p><strong className="text-text-main">2. Keep reviews constructive.</strong> Evaluate projects honestly and respectfully. Technical and community reviews represent peer opinions intended to help students improve.</p>
          <p><strong className="text-text-main">3. Accurate academic eligibility.</strong> ProjectFolio is dedicated to engineering and technology students and alumni.</p>
          <p><strong className="text-text-main">4. No spam or abusive behavior.</strong> Harassment, malicious links, and misleading submissions can be reported and removed by moderators.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
