import Link from "next/link";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-shell";
import type { TocItem } from "@/components/legal/legal-toc";
import { SITE_CONTACT } from "@/lib/site-contact";

export const metadata = {
  title: "Terms & Conditions",
  description:
    "Terms of Use governing accounts, project ownership, contributor attribution, acceptable use, and platform operation on ProjectFolio.",
  alternates: { canonical: "/terms" },
};

const TOC_ITEMS: TocItem[] = [
  { id: "acceptance", number: "01", label: "Acceptance of Terms" },
  { id: "eligibility", number: "02", label: "Eligibility & Registration" },
  { id: "account-responsibilities", number: "03", label: "Account Responsibilities" },
  { id: "ownership", number: "04", label: "Project Ownership" },
  { id: "ip-rights", number: "05", label: "Intellectual Property" },
  { id: "content-license", number: "06", label: "Display Permissions" },
  { id: "contributor-attribution", number: "07", label: "Contributor Attribution" },
  { id: "prohibited-activities", number: "08", label: "Prohibited Activities" },
  { id: "moderation", number: "09", label: "Community Moderation" },
  { id: "reporting-removal", number: "10", label: "Reporting & Removal" },
  { id: "third-party-links", number: "11", label: "Third-Party Services" },
  { id: "availability", number: "12", label: "Platform Availability" },
  { id: "warranties", number: "13", label: "Disclaimer of Warranties" },
  { id: "liability", number: "14", label: "Limitation of Liability" },
  { id: "termination", number: "15", label: "Suspension & Termination" },
  { id: "changes", number: "16", label: "Changes to Terms" },
  { id: "governing-law", number: "17", label: "Governing Law (India)" },
  { id: "contact", number: "18", label: "Contact Information" },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      currentPage="terms"
      eyebrow="Legal Agreement"
      title="Terms of Use"
      description="Clear, practical terms explaining how ProjectFolio works, what you own when you publish a project, and the standards that keep our community trustworthy for students and builders."
      tocItems={TOC_ITEMS}
    >
      <LegalSection id="acceptance" number="01" title="Introduction & Acceptance of Terms">
        <p>
          These Terms &amp; Conditions govern your access to and use of{" "}
          <strong>{SITE_CONTACT.brandName}</strong> ({SITE_CONTACT.domain}). By accessing the
          website, creating an account, or publishing content, you agree to be bound by these
          Terms along with our <Link href="/privacy">Privacy Policy</Link> and{" "}
          <Link href="/guidelines">Community Guidelines</Link>.
        </p>
        <p>
          If you do not agree with any part of these Terms, please discontinue use of the
          platform.
        </p>
      </LegalSection>

      <LegalSection id="eligibility" number="02" title="Eligibility & Account Registration">
        <p>
          ProjectFolio is designed for engineering and technology students, alumni, makers,
          researchers, and technology enthusiasts. To register an account, you must provide
          accurate information and be legally permitted to use online services under the laws
          applicable to you (at least 16 years old, or with appropriate parental/guardian
          consent where required).
        </p>
        <p>
          You may sign up using a verified email address and password or via Google OAuth. We
          reserve the right to decline or reclaim usernames that impersonate others, infringe
          trademarks, or mislead the community.
        </p>
      </LegalSection>

      <LegalSection id="account-responsibilities" number="03" title="User Account Responsibilities">
        <ul>
          <li>
            You are responsible for maintaining the confidentiality of your login credentials
            and for all activity that occurs under your account.
          </li>
          <li>
            You agree to keep your profile information accurate and avoid creating duplicate or
            automated accounts to manipulate likes, reviews, or Trending rankings.
          </li>
          <li>
            If you suspect unauthorized access to your account, update your password promptly
            and notify us via our <Link href="/contact">Contact page</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="ownership" number="04" title="Project Submissions & Ownership">
        <p>
          <strong>You retain full ownership of your work.</strong> Publishing a project,
          screenshot, gallery image, demo video, write-up, or link on ProjectFolio does not
          transfer copyright or intellectual property ownership of your project to us.
        </p>
        <p>
          You may edit, unpublish (switch to draft or private), or delete your projects at any
          time through your Dashboard.
        </p>
      </LegalSection>

      <LegalSection id="ip-rights" number="05" title="Intellectual Property Rights">
        <p>
          By submitting content to ProjectFolio, you confirm that you own the rights to publish
          it or have obtained the necessary permission from collaborators, open-source licenses,
          or institutions. Do not upload plagiarized projects, copyrighted assets without
          permission, or confidential materials subject to non-disclosure obligations.
        </p>
        <p>
          The ProjectFolio brand name, logo, interface design, and platform source code remain
          the intellectual property of ProjectFolio and may not be copied or redistributed
          without permission.
        </p>
      </LegalSection>

      <LegalSection id="content-license" number="06" title="User-Generated Content & Display Permissions">
        <p>
          To operate the platform, you grant ProjectFolio a limited, non-exclusive,
          royalty-free license to host, store, resize/optimize thumbnails, display, and index
          the content you choose to publish (such as public projects, profile info, reviews, and
          comments) solely for the purpose of running, promoting inside the platform, and
          improving ProjectFolio.
        </p>
        <p>
          This license ends when you delete the content or switch it to private, except for
          cached copies or backups that clear in the normal course of operation and any safety
          or moderation records retained under our <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection id="contributor-attribution" number="07" title="Contributor Attribution">
        <p>
          ProjectFolio supports verified team attribution through opt-in contributor
          invitations. Project owners are responsible for accurately inviting teammates and
          describing each role. Listed contributors appear publicly only after accepting their
          invitation.
        </p>
        <p>
          Disputes over project authorship or team credit should be raised first between team
          members; persistent bad-faith attribution disputes may be reported for moderator
          review.
        </p>
      </LegalSection>

      <LegalSection id="prohibited-activities" number="08" title="Prohibited Activities">
        <p>When using ProjectFolio, you agree not to:</p>
        <ul>
          <li>Violate any applicable law or our <Link href="/guidelines">Community Guidelines</Link>.</li>
          <li>Upload malicious code, phishing links, viruses, or harmful files.</li>
          <li>
            Attempt to bypass authentication, Row Level Security rules, rate limits, or
            administrative protections.
          </li>
          <li>Scrape private data or harvest user contact information without authorization.</li>
          <li>Harass, defame, impersonate, or threaten other community members.</li>
          <li>Manipulate views, likes, reviews, or Trending rankings through fake activity.</li>
        </ul>
      </LegalSection>

      <LegalSection id="moderation" number="09" title="Community Moderation">
        <p>
          ProjectFolio administrators review reported content and may take reasonable actions
          to keep the platform trustworthy—including editing visibility, removing violating
          content, dismissing unfounded reports, or suspending repeat offenders.
        </p>
        <p>
          Technical reviews, ratings, and comments reflect individual peer opinions and{" "}
          <strong>do not constitute formal technical certifications, academic grading, or
          endorsements</strong> by ProjectFolio.
        </p>
      </LegalSection>

      <LegalSection id="reporting-removal" number="10" title="Reporting & Content Removal">
        <p>
          If you encounter plagiarized work, copyright infringement, unsafe hardware guides,
          spam, or abusive behavior, use the in-app <strong>Report</strong> tool or submit a
          detailed notice via <Link href="/contact">projectfolio.store/contact</Link>. Please
          include the project link and supporting evidence so our moderators can respond
          accurately.
        </p>
      </LegalSection>

      <LegalSection id="third-party-links" number="11" title="Third-Party Services & Links">
        <p>
          Project listings frequently link to external websites such as GitHub repositories,
          live demos, YouTube videos, research papers, or cloud hosts. ProjectFolio does not
          control or endorse third-party sites and is not responsible for their availability,
          security, accuracy, or privacy practices.
        </p>
      </LegalSection>

      <LegalSection id="availability" number="12" title="Platform Availability">
        <p>
          We work to keep ProjectFolio reliable and accessible, but we may occasionally perform
          maintenance, update features, or experience outages caused by hosting or network
          providers. We do not guarantee uninterrupted, error-free availability at all times.
        </p>
      </LegalSection>

      <LegalSection id="warranties" number="13" title="Disclaimer of Warranties">
        <p>
          To the fullest extent permitted by applicable law, ProjectFolio is provided on an{" "}
          <strong>&ldquo;as is&rdquo; and &ldquo;as available&rdquo;</strong> basis without
          warranties of any kind, whether express or implied—including merchantability, fitness
          for a particular purpose, accuracy of user-submitted project claims, or
          non-infringement.
        </p>
      </LegalSection>

      <LegalSection id="liability" number="14" title="Limitation of Liability">
        <p>
          Subject to applicable law, ProjectFolio and its operators will not be liable for any
          indirect, incidental, special, consequential, or punitive damages—including loss of
          data, opportunities, or reputation—arising from your use of the platform, reliance on
          user-submitted projects or reviews, or interaction with external links.
        </p>
        <p>
          Nothing in these Terms limits liability where such limitation is prohibited by
          applicable law.
        </p>
      </LegalSection>

      <LegalSection id="termination" number="15" title="Suspension & Account Termination">
        <p>
          You may stop using ProjectFolio and delete your account at any time from{" "}
          <strong>Dashboard → Settings</strong>. We may suspend or terminate accounts that
          violate these Terms, our Community Guidelines, or pose a security or legal risk to
          the platform or other users.
        </p>
      </LegalSection>

      <LegalSection id="changes" number="16" title="Changes to These Terms">
        <p>
          We may update these Terms from time to time as ProjectFolio grows. Any updates will be
          posted here with an updated <strong>Last updated</strong> date. Continuing to use
          ProjectFolio after revised Terms take effect constitutes acceptance of those updates.
        </p>
      </LegalSection>

      <LegalSection id="governing-law" number="17" title="Governing Law & Dispute Resolution">
        <p>
          These Terms are governed by and interpreted in accordance with the laws of{" "}
          <strong>India</strong>, without regard to conflict-of-law principles. Where practical,
          parties agree to attempt good-faith informal resolution first by contacting us at{" "}
          <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>. Subject to
          applicable law, courts located in{" "}
          <strong>Maharashtra, India (Chhatrapati Sambhajinagar jurisdiction)</strong> shall
          have jurisdiction over disputes that cannot be resolved informally.
        </p>
      </LegalSection>

      <LegalSection id="contact" number="18" title="Contact Information">
        <p>For questions about these Terms, licensing, or compliance notices:</p>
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
            <strong>Contact Form:</strong> <Link href="/contact">projectfolio.store/contact</Link>
          </li>
        </ul>
      </LegalSection>
    </LegalPageShell>
  );
}
