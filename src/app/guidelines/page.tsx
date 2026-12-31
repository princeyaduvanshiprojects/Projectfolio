import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flag,
  Handshake,
  Scale,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import { LegalPageShell, LegalSection } from "@/components/legal/legal-shell";
import type { TocItem } from "@/components/legal/legal-toc";
import { SITE_CONTACT } from "@/lib/site-contact";

export const metadata = {
  title: "Community Guidelines",
  description:
    "Standards for authentic project submissions, verified contributor attribution, respectful collaboration, and safe engineering showcases on ProjectFolio.",
  alternates: { canonical: "/guidelines" },
};

const TOC_ITEMS: TocItem[] = [
  { id: "purpose", number: "01", label: "Purpose & Values" },
  { id: "authentic-work", number: "02", label: "Authentic Submissions" },
  { id: "contributor-credit", number: "03", label: "Contributor Credits" },
  { id: "intellectual-property", number: "04", label: "Intellectual Property" },
  { id: "respectful-collaboration", number: "05", label: "Respectful Collaboration" },
  { id: "prohibited-conduct", number: "06", label: "Prohibited Conduct" },
  { id: "hardware-software-safety", number: "07", label: "Hardware & Software Safety" },
  { id: "reporting-moderation", number: "08", label: "Reporting & Moderation" },
  { id: "consequences", number: "09", label: "Enforcement & Consequences" },
];

const CORE_PILLARS = [
  {
    icon: Sparkles,
    title: "Authentic Work",
    text: "Publish projects you actually built or meaningfully contributed to, with honest descriptions and real media.",
  },
  {
    icon: Users,
    title: "Honest Credit",
    text: "Recognize every teammate accurately through ProjectFolio's opt-in contributor invitation workflow.",
  },
  {
    icon: Handshake,
    title: "Constructive Feedback",
    text: "Evaluate ideas, architecture, and execution respectfully so builders leave with actionable insight.",
  },
  {
    icon: ShieldAlert,
    title: "Safety & Integrity",
    text: "Keep links, codebases, and hardware guides safe, properly licensed, and free from deceptive claims.",
  },
];

export default function GuidelinesPage() {
  return (
    <LegalPageShell
      currentPage="guidelines"
      eyebrow="Community Standards"
      title="Build a Better Engineering Community"
      description="ProjectFolio exists to give engineering students, independent builders, and technology enthusiasts a credible space to share real work, credit teammates fairly, and learn from each other."
      tocItems={TOC_ITEMS}
    >
      {/* Clean Overview Pillars */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CORE_PILLARS.map((pillar) => (
          <div
            key={pillar.title}
            className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-2"
          >
            <pillar.icon className="h-4.5 w-4.5 text-accent" />
            <h2 className="text-sm font-semibold text-text-main">{pillar.title}</h2>
            <p className="text-xs leading-relaxed text-text-muted">{pillar.text}</p>
          </div>
        ))}
      </div>

      <LegalSection id="purpose" number="01" title="Purpose & Community Values">
        <p>
          These guidelines apply to every project listing, cover image, gallery screenshot,
          demo video, profile, review, comment, and collaboration request shared on{" "}
          <strong>{SITE_CONTACT.brandName}</strong>.
        </p>
        <p>
          Whether you are publishing a first-year software prototype, a final-year hardware
          build, an AI research experiment, or a hackathon submission, our goal is to maintain
          a high-signal directory where <strong>projects speak louder than profiles</strong>.
        </p>
      </LegalSection>

      <LegalSection id="authentic-work" number="02" title="Authentic Project Submissions">
        <p>Every submission should accurately represent the work completed and its current stage:</p>
        <ul>
          <li>
            <strong>Original representation:</strong> Publish work you built, co-built, or adapted
            with clear explanation of what you created versus what came from starter templates or
            open-source libraries.
          </li>
          <li>
            <strong>Honest project status:</strong> Select the stage that matches reality
            (<em>Idea</em>, <em>In Development</em>, <em>Prototype</em>, <em>Completed</em>,{" "}
            <em>Open Source</em>, or <em>Looking for Contributors</em>).
          </li>
          <li>
            <strong>Genuine visuals:</strong> Upload real screenshots, schematics, PCB renders, or
            demo videos of the project rather than unrelated stock photos or misleading mockups.
          </li>
          <li>
            <strong>Verified metrics &amp; claims:</strong> Do not fabricate awards, benchmark
            numbers, user counts, or institutional endorsements.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="contributor-credit" number="03" title="Accurate Contributor Credits">
        <p>
          Fair attribution is a foundational principle of ProjectFolio. Team projects should
          recognize each contributor for their actual role (such as firmware, backend API, ML
          modeling, PCB layout, UI design, or documentation).
        </p>
        <ul>
          <li>
            <strong>Mutual consent:</strong> Project owners invite teammates via ProjectFolio&apos;s
            contributor invitation system. A contributor appears publicly only after accepting
            their invitation.
          </li>
          <li>
            <strong>No inflated or missing credits:</strong> Do not omit teammates who performed
            meaningful work, and do not list individuals who did not participate in the build.
          </li>
          <li>
            <strong>Clear role descriptions:</strong> Describe each person&apos;s contribution
            accurately so recruiters, mentors, and peers can evaluate real engineering ownership.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="intellectual-property" number="04" title="Intellectual Property Respect">
        <p>
          Respect the copyrights, software licenses, patents, and research rights of other
          creators and institutions:
        </p>
        <ul>
          <li>
            <strong>Cite sources &amp; dependencies:</strong> Credit open-source repositories,
            datasets, academic papers, CAD models, and tutorials that influenced your work.
          </li>
          <li>
            <strong>Honor license terms:</strong> Ensure any reused code, images, or firmware
            components comply with their applicable licenses before showcasing derivatives.
          </li>
          <li>
            <strong>Confidential work:</strong> Do not publish proprietary employer code,
            unpublished institutional research, or NDA-restricted client material without explicit
            permission.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="respectful-collaboration" number="05" title="Respectful Collaboration">
        <p>
          Reviews and comment threads exist to help builders improve their technical decisions
          and discover new collaborators.
        </p>
        <ul>
          <li>
            <strong>Critique the work, not the person:</strong> Focus peer reviews on usability,
            architecture, documentation, novelty, and engineering execution.
          </li>
          <li>
            <strong>Good-faith reviews:</strong> Project owners cannot review their own projects.
            Do not coordinate artificial likes, ratings, or reciprocal review rings to manipulate
            Trending rankings.
          </li>
          <li>
            <strong>Inclusive dialogue:</strong> Welcome builders of every skill level, academic
            background, discipline, and region.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="prohibited-conduct" number="06" title="Prohibited Conduct">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-text-main">
            <AlertTriangle className="h-4 w-4 text-warning" />
            The following activities are strictly prohibited on ProjectFolio:
          </p>
          <ul className="text-sm">
            <li>
              <strong>Plagiarism &amp; stolen work:</strong> Copying another student&apos;s, team&apos;s,
              or developer&apos;s project and presenting it as your own.
            </li>
            <li>
              <strong>Harassment &amp; discrimination:</strong> Personal attacks, threats, hate
              speech, doxxing, or discrimination based on identity, background, or institution.
            </li>
            <li>
              <strong>Impersonation:</strong> Pretending to be another creator, faculty member,
              judge, organization, or ProjectFolio administrator.
            </li>
            <li>
              <strong>Spam &amp; self-promotion abuse:</strong> Flooding listings, comment threads,
              or reviews with unrelated promotions, affiliate links, or duplicate submissions.
            </li>
            <li>
              <strong>Misleading or malicious links:</strong> Linking to phishing pages, malware,
              credential harvesters, or deceptive downloads.
            </li>
            <li>
              <strong>Ranking manipulation:</strong> Creating fake accounts, automating views or
              likes, or gaming the Trending leaderboard.
            </li>
          </ul>
        </div>
      </LegalSection>

      <LegalSection id="hardware-software-safety" number="07" title="Responsible Hardware & Software Sharing">
        <p className="flex items-center gap-2 text-sm font-medium text-text-main">
          <Cpu className="h-4 w-4 text-accent" />
          Engineering safety matters beyond the screen
        </p>
        <ul>
          <li>
            <strong>Electrical &amp; mechanical safety:</strong> When publishing robotics, power
            electronics, drone, battery, or IoT builds, clearly note relevant safety warnings
            (voltage limits, lithium-ion handling, thermal risks, or moving-part hazards).
          </li>
          <li>
            <strong>Cybersecurity ethics:</strong> Security research and vulnerability demos must
            remain educational and defensive. Do not publish live exploits, leaked credentials,
            private API keys, or instructions for unauthorized system access.
          </li>
          <li>
            <strong>Personal data hygiene:</strong> Scrub real user emails, tokens, phone numbers,
            and sensitive records from screenshots, demo videos, and linked repositories before
            publishing.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="reporting-moderation" number="08" title="Community Reporting & Moderation">
        <p className="flex items-center gap-2 text-sm font-medium text-text-main">
          <Flag className="h-4 w-4 text-accent" />
          How to flag an issue
        </p>
        <p>
          Signed-in members can report any project, profile, review, or comment directly using
          the in-app <strong>Report</strong> action. Every report enters the moderation queue,
          where administrators review evidence and document resolution notes in an internal audit
          log.
        </p>
        <p>
          Reports and reporter identities are kept private via database access controls. For
          urgent safety concerns, copyright takedown requests, or moderation appeals, please
          reach out through our <Link href="/contact">Contact page</Link>.
        </p>
      </LegalSection>

      <LegalSection id="consequences" number="09" title="Consequences for Violations">
        <p className="flex items-center gap-2 text-sm font-medium text-text-main">
          <Scale className="h-4 w-4 text-accent" />
          Proportionate enforcement
        </p>
        <p>
          Moderators weigh the severity, context, and repeat history of a violation. Depending
          on the issue, actions may include:
        </p>
        <ul>
          <li>
            <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-text-subtle" />
            A warning or request to edit misleading details, add missing credits, or remove
            unsafe content.
          </li>
          <li>
            <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-text-subtle" />
            Temporary hiding or permanent removal of a project, review, comment, or media file.
          </li>
          <li>
            <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-text-subtle" />
            Removal from featured placements or Trending rankings for suspected manipulation.
          </li>
          <li>
            <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5 text-text-subtle" />
            Temporary suspension or permanent termination of accounts for severe or repeated
            breaches.
          </li>
        </ul>
      </LegalSection>
    </LegalPageShell>
  );
}
