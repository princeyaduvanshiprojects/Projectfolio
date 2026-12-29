import { Mail, MessageSquare } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-text-main">Contact ProjectFolio</h1>
        <p className="text-sm text-text-muted">
          Questions about academic eligibility, institutional showcases, moderation appeals, or bug reports?
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border-main bg-bg-card p-6 space-y-2">
            <Mail className="h-5 w-5 text-accent" />
            <h2 className="text-base font-semibold text-text-main">General Support</h2>
            <p className="text-sm text-text-muted">hello@projectfolio.example</p>
          </div>
          <div className="rounded-xl border border-border-main bg-bg-card p-6 space-y-2">
            <MessageSquare className="h-5 w-5 text-accent-sky" />
            <h2 className="text-base font-semibold text-text-main">Moderation &amp; Safety</h2>
            <p className="text-sm text-text-muted">Use the in-app Report action on any project, review, or comment for immediate queue triage.</p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
