import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-text-main">Terms &amp; Conditions</h1>
        <div className="rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8 space-y-5 text-sm text-text-muted leading-relaxed">
          <p><strong className="text-text-main">Eligibility:</strong> ProjectFolio is intended for current and former students of engineering and technology programs.</p>
          <p><strong className="text-text-main">Content ownership:</strong> You retain full ownership of the projects, screenshots, descriptions, and external links you publish.</p>
          <p><strong className="text-text-main">Reviews disclaimer:</strong> Technical and community reviews represent user opinions and do not constitute formal technical certifications.</p>
          <p><strong className="text-text-main">Moderation:</strong> Administrators may remove plagiarized, abusive, or unsafe content and suspend accounts that violate our Community Guidelines.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
