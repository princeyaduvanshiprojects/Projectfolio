import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-shell";
import type { TocItem } from "@/components/legal/legal-toc";
import { SITE_CONTACT } from "@/lib/site-contact";

export const metadata = {
  title: "Privacy Policy",
  description:
    "Learn how ProjectFolio collects, stores, protects, and deletes account, profile, project, and engagement data.",
  alternates: { canonical: "/privacy" },
};

const TOC_ITEMS: TocItem[] = [
  { id: "introduction", number: "01", label: "Introduction" },
  { id: "information-collected", number: "02", label: "Information We Collect" },
  { id: "auth-account", number: "03", label: "Account & Authentication" },
  { id: "profile-project", number: "04", label: "Profiles & Projects" },
  { id: "user-content", number: "05", label: "User-Generated Content" },
  { id: "how-used", number: "06", label: "How Information Is Used" },
  { id: "storage-security", number: "07", label: "Storage & Security" },
  { id: "cookies-analytics", number: "08", label: "Cookies & Analytics" },
  { id: "third-parties", number: "09", label: "Third-Party Services" },
  { id: "data-sharing", number: "10", label: "Data Sharing" },
  { id: "retention", number: "11", label: "Data Retention" },
  { id: "privacy-rights", number: "12", label: "Your Privacy Rights" },
  { id: "account-deletion", number: "13", label: "Account & Data Deletion" },
  { id: "childrens-privacy", number: "14", label: "Children's Privacy" },
  { id: "changes", number: "15", label: "Policy Changes" },
  { id: "contact", number: "16", label: "Privacy Contact" },
];

export default function PrivacyPage() {
  return (
    <LegalPageShell
      currentPage="privacy"
      eyebrow="Privacy & Data Protection"
      title="Your Privacy Matters"
      description="This policy explains plainly what data ProjectFolio collects, how our authentication and database controls protect it, and the choices you have over your account—matching how the platform actually operates."
      tocItems={TOC_ITEMS}
    >
      {/* Quick Factual Summary Box */}
      <div className="rounded-xl border border-border-subtle bg-bg-card p-5 sm:p-6 space-y-3">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-accent">
          At a glance
        </p>
        <ul className="grid grid-cols-1 gap-2.5 text-sm text-text-muted sm:grid-cols-2">
          <li>
            <strong className="text-text-main">No ad networks:</strong> We do not run third-party
            advertising trackers or sell personal data.
          </li>
          <li>
            <strong className="text-text-main">Private by default:</strong> Bookmarks, drafts,
            pending invites, and private profiles stay restricted by Row Level Security.
          </li>
          <li>
            <strong className="text-text-main">Self-serve deletion:</strong> Permanently delete
            your account anytime in Dashboard → Settings.
          </li>
          <li>
            <strong className="text-text-main">Minimal cookies:</strong> Session cookies for
            sign-in and local storage for your theme preference.
          </li>
        </ul>
      </div>

      <LegalSection id="introduction" number="01" title="Introduction">
        <p>
          Welcome to <strong>{SITE_CONTACT.brandName}</strong> ({SITE_CONTACT.domain}), a
          project showcase, discovery, and contributor recognition platform built for
          engineering students and technology enthusiasts.
        </p>
        <p>
          By creating an account or using ProjectFolio, you agree to the practices described in
          this Privacy Policy. If you do not agree with these terms, please refrain from using
          the platform.
        </p>
      </LegalSection>

      <LegalSection id="information-collected" number="02" title="Information We Collect">
        <p>We only collect data required to operate ProjectFolio&apos;s core features:</p>
        <ul>
          <li>
            <strong>Information you provide directly:</strong> Name, username, email address,
            academic details, skills, interests, social links, project submissions, uploaded
            media, reviews, comments, contributor invitations, moderation reports, and contact
            form inquiries.
          </li>
          <li>
            <strong>Authentication data:</strong> Managed securely by Supabase Auth, including
            email verification status and OAuth identifiers when signing in with Google.
          </li>
          <li>
            <strong>Platform engagement data:</strong> Likes, bookmarks, follows, notification
            read states, and aggregate project view counts.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="auth-account" number="03" title="Account & Authentication Information">
        <p>
          ProjectFolio uses <strong>Supabase Auth</strong> for account registration, email
          verification, password resets, and optional <strong>Google OAuth</strong> sign-in.
        </p>
        <ul>
          <li>
            When you register with email and password, passwords are encrypted and managed
            directly by Supabase Auth; ProjectFolio never stores plaintext passwords.
          </li>
          <li>
            When you sign in with Google, we receive the basic profile identity shared by
            Google (such as your email address, display name, and avatar URL) to create or
            authenticate your account.
          </li>
          <li>
            We store an account role (standard user or administrator) and status (such as active
            or suspended) for access control and platform safety.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="profile-project" number="04" title="Profile & Project Information">
        <p>
          During onboarding and in <strong>Dashboard → Settings</strong>, you may choose to
          provide profile fields including your full name, username, headline, bio, education
          program, specialization, institution, graduation year, location, skills, interests,
          avatar image, and links to GitHub, LinkedIn, or a personal website.
        </p>
        <p>
          When publishing a project, you provide information such as the project title,
          tagline, description, problem statement, proposed solution, key features, how it
          works, category, technologies, project type, status, academic context, achievements,
          external links (GitHub, live demo, documentation, video, or research paper), cover
          image, gallery screenshots, or uploaded demo videos.
        </p>
        <p>
          You control visibility settings on both your profile (<em>public</em> or{" "}
          <em>private</em>) and each project (<em>draft</em>, <em>private</em>, or{" "}
          <em>public</em>).
        </p>
      </LegalSection>

      <LegalSection id="user-content" number="05" title="User-Generated Content & Interactions">
        <p>
          When you interact with the community, we store the content you submit so the platform
          can display it and notify relevant users:
        </p>
        <ul>
          <li>
            <strong>Reviews &amp; ratings:</strong> Peer review feedback, review category, and
            numerical criterion ratings.
          </li>
          <li>
            <strong>Comments &amp; replies:</strong> Discussion messages linked to specific
            projects and optional parent comments.
          </li>
          <li>
            <strong>Contributor invitations:</strong> Roles, contribution notes, invitation
            status, and—when inviting a teammate who has not yet registered—the invited email
            address. Pending invitations are visible only to the sender, invitee, and admins.
          </li>
          <li>
            <strong>Reports &amp; contact inquiries:</strong> Content reports submitted via the
            Report tool (including reason and optional description) and messages sent through
            our <Link href="/contact">Contact form</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="how-used" number="06" title="How Information Is Used">
        <p>We use the information collected exclusively to:</p>
        <ul>
          <li>Authenticate users, maintain sessions, and protect private routes.</li>
          <li>Display public creator portfolios, project pages, search results, and rankings.</li>
          <li>
            Process contributor invitations, likes, bookmarks, follows, reviews, comments, and
            in-app notifications.
          </li>
          <li>Calculate aggregate view counts and fair Trending leaderboard scores.</li>
          <li>Review moderation reports, prevent spam/abuse, and respond to support requests.</li>
          <li>Maintain security, troubleshoot bugs, and improve platform reliability.</li>
        </ul>
      </LegalSection>

      <LegalSection id="storage-security" number="07" title="Data Storage & Security">
        <p>
          Structured application data is stored in <strong>PostgreSQL hosted on Supabase</strong>{" "}
          with <strong>Row Level Security (RLS)</strong> enabled across tables. RLS ensures that:
        </p>
        <ul>
          <li>
            Bookmarks, notification history, draft/private projects, private profiles, and
            pending contributor invitations are restricted to authorized accounts.
          </li>
          <li>
            Moderation reports, contact inquiries, and administrative audit logs are accessible
            only to administrators.
          </li>
          <li>
            Uploaded files are stored in Supabase Storage buckets (<code>avatars</code> and{" "}
            <code>project-media</code> for images up to 5&nbsp;MB, and{" "}
            <code>project-videos</code> for videos up to 50&nbsp;MB), organized under
            user-scoped folders (<code>&lt;user_id&gt;/</code>) so users can only modify or
            delete their own files.
          </li>
        </ul>
        <p>
          No online service can guarantee absolute security, so we encourage using strong
          passwords and avoiding sensitive personal credentials inside public screenshots or
          repositories.
        </p>
      </LegalSection>

      <LegalSection id="cookies-analytics" number="08" title="Cookies, Local Storage & Analytics">
        <p>ProjectFolio keeps browser storage minimal and functional:</p>
        <ul>
          <li>
            <strong>Authentication cookies:</strong> Strictly necessary session cookies set via{" "}
            <code>@supabase/ssr</code> to keep you signed in and validate server-side requests.
          </li>
          <li>
            <strong>Theme preference:</strong> A local storage entry (
            <code>projectfolio-theme</code>) that remembers whether you prefer dark or light
            mode.
          </li>
          <li>
            <strong>Aggregate project analytics:</strong> Project pages record view counts
            through our <code>project_views</code> table and database RPC function so creators
            can track interest. ProjectFolio does <strong>not</strong> use third-party ad
            networks, cross-site tracking pixels, or external commercial analytics SDKs.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="third-parties" number="09" title="Third-Party Services">
        <p>ProjectFolio relies on a focused set of infrastructure providers to run:</p>
        <ul>
          <li>
            <strong>Supabase:</strong> Managed PostgreSQL database, authentication, session
            management, and file storage.
          </li>
          <li>
            <strong>Google OAuth (optional):</strong> Used only if you choose &ldquo;Continue
            with Google&rdquo; to sign in or register.
          </li>
          <li>
            <strong>Google Fonts (via Next.js):</strong> Typography assets (<em>Plus Jakarta
            Sans</em> and <em>JetBrains Mono</em>) loaded with self-hosted optimization where
            supported by the build.
          </li>
          <li>
            <strong>External links you visit:</strong> Projects may link to external sites such
            as GitHub, live demos, YouTube, or documentation. Those external services operate
            under their own privacy policies.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="data-sharing" number="10" title="Data Sharing">
        <p>
          <strong>We do not sell, rent, or trade your personal data.</strong> Data is shared only
          in the following limited situations:
        </p>
        <ul>
          <li>
            <strong>Public content you choose to publish:</strong> Public profiles, published
            projects, accepted contributor credits, reviews, and comments are visible to
            visitors.
          </li>
          <li>
            <strong>Infrastructure providers:</strong> Hosting, database, and authentication
            providers processing data strictly to run ProjectFolio on our behalf.
          </li>
          <li>
            <strong>Legal compliance &amp; safety:</strong> When required by applicable law,
            valid legal process, or to investigate fraud, security incidents, or severe abuse.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="retention" number="11" title="Data Retention">
        <p>
          We retain your profile, projects, and interaction records for as long as your account
          remains active or as necessary to provide the platform. Aggregate view counts, safety
          reports, and administrative audit logs may be retained for security, fraud prevention,
          or moderation accountability even after individual content changes.
        </p>
      </LegalSection>

      <LegalSection id="privacy-rights" number="12" title="Your Privacy Rights">
        <p>Depending on applicable law, you have the right to:</p>
        <ul>
          <li>Access and review the personal profile information associated with your account.</li>
          <li>Edit or update your profile, academic details, social links, and project entries.</li>
          <li>
            Control visibility by switching your profile to <em>private</em> or moving projects
            to <em>draft</em> or <em>private</em> mode.
          </li>
          <li>Remove comments, reviews, bookmarks, or projects you previously published.</li>
          <li>Request permanent deletion of your account and associated data.</li>
          <li>Contact us with questions regarding how your information is handled.</li>
        </ul>
      </LegalSection>

      <LegalSection id="account-deletion" number="13" title="Account Deletion & Data Requests">
        <p>
          You can permanently delete your account at any time from{" "}
          <strong>Dashboard → Settings</strong>. Confirming account deletion removes your
          profile record and cascades deletion to associated personal records (such as owned
          projects, bookmarks, likes, follows, and notifications). Where the server-side admin
          service key is configured, your underlying Supabase Auth user record is also
          permanently deleted.
        </p>
        <p>
          If you need assistance removing specific uploaded media or submitting a manual data
          deletion request, please contact us at{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a> or via our{" "}
          <Link href="/contact">Contact page</Link>.
        </p>
      </LegalSection>

      <LegalSection id="childrens-privacy" number="14" title="Children's Privacy">
        <p>
          ProjectFolio is intended for college/university engineering students, alumni, and
          technology enthusiasts—generally users aged 16 and above (or the minimum digital
          consent age applicable in your jurisdiction). We do not knowingly collect personal
          information from children under 13. If you believe a child has submitted personal data
          inappropriately, please contact us so we can review and remove it promptly.
        </p>
      </LegalSection>

      <LegalSection id="changes" number="15" title="Changes to This Policy">
        <p>
          We may update this Privacy Policy periodically as ProjectFolio introduces new features
          or updates its infrastructure. When changes are made, we revise the{" "}
          <strong>Last updated</strong> date at the top of this page. Continued use of the
          platform after updates take effect indicates acceptance of the revised policy.
        </p>
      </LegalSection>

      <LegalSection id="contact" number="16" title="Contact for Privacy Questions">
        <p>
          If you have questions about this Privacy Policy, your data rights, or a deletion
          request, reach out to us directly:
        </p>
        <ul>
          <li>
            <strong>Email:</strong>{" "}
            <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
          </li>
          <li>
            <strong>Phone / WhatsApp:</strong>{" "}
            <a href={SITE_CONTACT.phoneHref}>{SITE_CONTACT.phoneDisplay}</a>
          </li>
          <li>
            <strong>Location:</strong> {SITE_CONTACT.location}
          </li>
          <li>
            <strong>Online form:</strong> <Link href="/contact">projectfolio.store/contact</Link>
          </li>
        </ul>
      </LegalSection>
    </LegalPageShell>
  );
}
