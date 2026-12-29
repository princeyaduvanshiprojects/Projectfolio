import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 space-y-6">
        <h1 className="text-3xl font-bold text-text-main">Privacy Policy</h1>
        <div className="rounded-2xl border border-border-main bg-bg-card p-6 sm:p-8 space-y-5 text-sm text-text-muted leading-relaxed">
          <p><strong className="text-text-main">Data we collect:</strong> Account credentials managed securely via Supabase Auth, student academic declarations, published project details, reviews, comments, and notification states.</p>
          <p><strong className="text-text-main">Private by default:</strong> Bookmarks, pending contributor invitations, private profiles, and private/draft projects are protected by PostgreSQL Row Level Security and are never exposed publicly.</p>
          <p><strong className="text-text-main">Privacy-friendly analytics:</strong> Project view metrics track aggregate counts without exposing personal visitor information.</p>
          <p><strong className="text-text-main">Account deletion:</strong> You may permanently delete your account and associated profile data at any time from Dashboard → Settings.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
