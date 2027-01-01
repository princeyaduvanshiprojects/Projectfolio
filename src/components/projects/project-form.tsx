"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  Save,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ImageUpload } from "./image-upload";
import { MultiImageUpload, type ReferenceImageItem } from "./multi-image-upload";
import { ProjectGallery } from "./project-gallery";
import { VideoUpload } from "./video-upload";
import {
  CONTRIBUTOR_ROLES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  PROJECT_VISIBILITIES,
} from "@/lib/constants";
import { createProjectAction, updateProjectAction } from "@/lib/actions/projects";
import { inviteContributorAction } from "@/lib/actions/contributors";
import {
  trackCollaborationInviteSent,
  trackProjectCreate,
  trackProjectSubmit,
} from "@/lib/analytics/ga4";
import type { Category, Project, Technology } from "@/lib/types";

interface PendingCollaboratorInvite {
  id: string;
  identifier: string;
  role: string;
  contribution_description: string;
}

interface ProjectFormProps {
  mode: "create" | "edit";
  userId?: string | null;
  categories: Category[];
  technologies: Technology[];
  initialProject?: Project;
}

export function ProjectForm({
  mode,
  userId,
  categories,
  technologies,
  initialProject,
}: ProjectFormProps) {
  const router = useRouter();
  const [title, setTitle] = React.useState(initialProject?.title || "");
  const [tagline, setTagline] = React.useState(initialProject?.tagline || "");
  const [description, setDescription] = React.useState(initialProject?.description || "");
  const [problemStatement, setProblemStatement] = React.useState(initialProject?.problem_statement || "");
  const [solution, setSolution] = React.useState(initialProject?.solution || "");
  const [targetAudience, setTargetAudience] = React.useState(initialProject?.target_audience || "");
  const [howItWorks, setHowItWorks] = React.useState(initialProject?.how_it_works || "");
  const [features, setFeatures] = React.useState(initialProject?.features || "");
  const [achievements, setAchievements] = React.useState(initialProject?.achievements || "");
  const [academicContext, setAcademicContext] = React.useState(initialProject?.academic_context || "");
  const [categoryId, setCategoryId] = React.useState(
    initialProject?.category_id || (categories[0]?.id?.includes("-") && categories[0].id.length === 36 ? categories[0].id : "")
  );
  const [projectType, setProjectType] = React.useState(initialProject?.project_type || PROJECT_TYPES[0]);
  const [status, setStatus] = React.useState(initialProject?.status || PROJECT_STATUSES[3]);
  const [visibility, setVisibility] = React.useState<"public" | "unlisted" | "private">(
    initialProject?.visibility || "public"
  );
  const [coverImageUrl, setCoverImageUrl] = React.useState(initialProject?.cover_image_url || "");
  const [githubUrl, setGithubUrl] = React.useState(initialProject?.github_url || "");
  const [demoUrl, setDemoUrl] = React.useState(initialProject?.demo_url || "");
  const [documentationUrl, setDocumentationUrl] = React.useState(initialProject?.documentation_url || "");
  const [videoUrl, setVideoUrl] = React.useState(initialProject?.video_url || "");
  const [paperUrl, setPaperUrl] = React.useState(initialProject?.paper_url || "");
  const [selectedTechIds, setSelectedTechIds] = React.useState<string[]>(
    initialProject?.technologies?.map((t) => t.id) || []
  );
  const [customTechs, setCustomTechs] = React.useState("");
  const [gallery, setGallery] = React.useState<ReferenceImageItem[]>(
    [...(initialProject?.media || [])]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((m) => ({
        url: m.media_url,
        alt_text: m.alt_text || "",
      }))
  );
  const [previewMode, setPreviewMode] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [submitState, setSubmitState] = React.useState<"idle" | "draft" | "publish" | "inviting" | "redirecting">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);

  // Collaborator invites (queued while creating a new project, sent on save/publish)
  const [pendingInvites, setPendingInvites] = React.useState<PendingCollaboratorInvite[]>([]);
  const [collabIdentifier, setCollabIdentifier] = React.useState("");
  const [collabRole, setCollabRole] = React.useState<string>(CONTRIBUTOR_ROLES[1]);
  const [collabDescription, setCollabDescription] = React.useState("");
  const [collabError, setCollabError] = React.useState<string | null>(null);
  const [createdResult, setCreatedResult] = React.useState<{
    id: string;
    slug: string;
    isDraft: boolean;
    sentCount: number;
    issues: Array<{ identifier: string; message: string }>;
  } | null>(null);

  const FIELD_LABELS: Record<string, string> = {
    title: "Project title",
    tagline: "Short tagline",
    description: "Project overview",
    cover_image_url: "Cover image URL",
    github_url: "GitHub URL",
    demo_url: "Live demo URL",
    documentation_url: "Documentation URL",
    video_url: "Video URL",
    paper_url: "Research paper URL",
    gallery_urls: "Reference images",
  };

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function getFieldError(field: string): string | undefined {
    return fieldErrors[field]?.[0];
  }

  function fieldErrClass(field: string): string {
    return getFieldError(field) ? "border-error focus-visible:ring-error" : "";
  }

  function toggleTech(id: string) {
    setSelectedTechIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function validatePendingCollaborator(
    identifierRaw: string,
    descRaw: string
  ): { ok: true; identifier: string; description: string } | { ok: false; error: string } {
    const trimmedId = identifierRaw.trim();
    const cleaned = trimmedId.replace(/^@/, "");
    if (cleaned.length < 2) {
      return { ok: false, error: "Enter a collaborator username or email." };
    }
    if (cleaned.includes("@")) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
        return { ok: false, error: "Invalid email." };
      }
    } else if (!/^[a-z0-9_.-]{2,32}$/i.test(cleaned)) {
      return { ok: false, error: "Enter a valid email address or username." };
    }
    const trimmedDesc = descRaw.trim();
    if (trimmedDesc.length < 5) {
      return { ok: false, error: "Describe their contribution (at least 5 characters)." };
    }
    return { ok: true, identifier: trimmedId, description: trimmedDesc };
  }

  function handleAddPendingInvite() {
    setCollabError(null);
    const check = validatePendingCollaborator(collabIdentifier, collabDescription);
    if (!check.ok) {
      setCollabError(check.error);
      return;
    }
    const normalizedKey = check.identifier.replace(/^@/, "").toLowerCase();
    if (
      pendingInvites.some(
        (item) => item.identifier.replace(/^@/, "").toLowerCase() === normalizedKey
      )
    ) {
      setCollabError("This collaborator is already in your invite list.");
      return;
    }
    setPendingInvites((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        identifier: check.identifier,
        role: collabRole,
        contribution_description: check.description,
      },
    ]);
    setCollabIdentifier("");
    setCollabDescription("");
  }

  function handleRemovePendingInvite(id: string) {
    setPendingInvites((prev) => prev.filter((item) => item.id !== id));
  }

  async function submitProject(isDraft: boolean) {
    if (loading) return;
    setError(null);
    setFieldErrors({});
    setSavedMsg(null);
    setCollabError(null);

    // Instant client-side checks to avoid wasted server round-trips
    const trimmedTitle = title.trim();
    const trimmedTagline = tagline.trim();
    const trimmedDescription = description.trim();
    const localErrors: Record<string, string[]> = {};
    if (trimmedTitle.length < 3) {
      localErrors.title = ["Project title must be at least 3 characters."];
    }
    if (trimmedTagline.length < 10) {
      localErrors.tagline = ["Write a short tagline (at least 10 characters)."];
    }
    if (trimmedDescription.length < 20) {
      localErrors.description = ["Provide a clear project overview (at least 20 characters)."];
    }
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setError(Object.values(localErrors)[0][0]);
      requestAnimationFrame(() => {
        errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    // Include any collaborator currently typed in the input fields (even if user didn't click Add yet)
    const invitesToSend: PendingCollaboratorInvite[] = [...pendingInvites];
    if (mode === "create" && collabIdentifier.trim()) {
      const check = validatePendingCollaborator(collabIdentifier, collabDescription);
      if (!check.ok) {
        setCollabError(check.error);
        setError(`Collaborator invite: ${check.error}`);
        requestAnimationFrame(() => {
          errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        return;
      }
      const normalizedKey = check.identifier.replace(/^@/, "").toLowerCase();
      if (
        !invitesToSend.some(
          (item) => item.identifier.replace(/^@/, "").toLowerCase() === normalizedKey
        )
      ) {
        invitesToSend.push({
          id: "inline",
          identifier: check.identifier,
          role: collabRole,
          contribution_description: check.description,
        });
      }
    }

    setLoading(true);
    setSubmitState(isDraft ? "draft" : "publish");

    const payload = {
      title: trimmedTitle,
      tagline: trimmedTagline,
      description: trimmedDescription,
      problem_statement: problemStatement,
      solution,
      target_audience: targetAudience,
      how_it_works: howItWorks,
      features,
      achievements,
      academic_context: academicContext,
      category_id: categoryId && categoryId.length === 36 ? categoryId : "",
      project_type: projectType,
      status,
      visibility,
      is_draft: isDraft,
      cover_image_url: coverImageUrl,
      github_url: githubUrl,
      demo_url: demoUrl,
      documentation_url: documentationUrl,
      video_url: videoUrl,
      paper_url: paperUrl,
      technology_ids: selectedTechIds,
      custom_technologies: customTechs,
      gallery_urls: gallery,
    };

    const res =
      mode === "create"
        ? await createProjectAction(payload)
        : await updateProjectAction(initialProject!.id, payload);

    if (!res.ok) {
      setLoading(false);
      setSubmitState("idle");
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      setError(res.error || "Could not save project.");
      requestAnimationFrame(() => {
        errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }

    if (mode === "create") {
      trackProjectCreate({
        projectType,
        status,
        visibility,
        isDraft,
      });
    }

    if (!isDraft) {
      trackProjectSubmit({
        mode,
        projectType,
        status,
        visibility,
      });
    }

    if (mode === "create" && res.data) {
      const target = isDraft
        ? `/dashboard/projects/${res.data.id}/edit`
        : `/projects/${res.data.slug}`;

      if (invitesToSend.length > 0) {
        setSubmitState("inviting");
        let sentCount = 0;
        const issues: Array<{ identifier: string; message: string }> = [];

        for (const invite of invitesToSend) {
          const inviteRes = await inviteContributorAction({
            project_id: res.data.id,
            identifier: invite.identifier,
            role: invite.role,
            contribution_description: invite.contribution_description,
          });
          if (!inviteRes.ok) {
            issues.push({
              identifier: invite.identifier,
              message: inviteRes.error || "Unable to send invitation.",
            });
          } else {
            sentCount += 1;
            trackCollaborationInviteSent({
              role: invite.role,
              deliveryStatus: inviteRes.emailStatus || "saved",
            });
            if (inviteRes.emailStatus === "failed" || inviteRes.emailStatus === "not_configured") {
              issues.push({
                identifier: invite.identifier,
                message: `Invitation saved, but email delivery failed${
                  inviteRes.emailError ? `: ${inviteRes.emailError}` : "."
                }`,
              });
            }
          }
        }

        if (issues.length > 0) {
          setLoading(false);
          setSubmitState("idle");
          setPendingInvites([]);
          setCollabIdentifier("");
          setCollabDescription("");
          setCreatedResult({
            id: res.data.id,
            slug: res.data.slug,
            isDraft,
            sentCount,
            issues,
          });
          return;
        }
      }

      setSubmitState("redirecting");
      router.push(target);
      return;
    }

    setLoading(false);
    setSubmitState("idle");
    setSavedMsg(isDraft ? "Draft saved." : "Project published and updated.");
  }

  if (createdResult) {
    return (
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-text-main">
              {createdResult.isDraft ? "Draft saved" : "Project published"}
            </h2>
            <p className="text-sm text-text-muted">
              {createdResult.sentCount > 0
                ? `${createdResult.sentCount} collaborator ${
                    createdResult.sentCount === 1 ? "invitation" : "invitations"
                  } processed, with a few items to review below.`
                : "Your project was created, but some collaborator invitations need attention."}
            </p>
          </div>
        </div>
        <ul className="space-y-2 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
          {createdResult.issues.map((issue, idx) => (
            <li key={`${issue.identifier}-${idx}`}>
              <strong className="font-medium">{issue.identifier}:</strong> {issue.message}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/dashboard/projects/${createdResult.id}/edit`}
            className={buttonClasses("primary", "sm")}
          >
            Manage Collaborators
          </Link>
          {!createdResult.isDraft && (
            <Link
              href={`/projects/${createdResult.slug}`}
              className={buttonClasses("outline", "sm")}
            >
              View Project
            </Link>
          )}
        </div>
      </section>
    );
  }

  if (previewMode) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between rounded-xl border border-accent/30 bg-accent/10 px-4 py-3">
          <p className="text-sm font-medium text-accent">Preview Mode — this is how your project will look</p>
          <Button variant="secondary" size="sm" onClick={() => setPreviewMode(false)}>
            Back to Editor
          </Button>
        </div>
        <div className="rounded-2xl border border-border-main bg-bg-card p-5 sm:p-8 space-y-6">
          {(coverImageUrl || gallery.length > 0) && (
            <ProjectGallery
              coverImageUrl={coverImageUrl}
              media={gallery.map((item, idx) => ({
                id: `preview-${idx}`,
                project_id: "preview",
                media_url: item.url,
                media_type: "image",
                alt_text: item.alt_text || `${title || "Project"} reference ${idx + 1}`,
                display_order: idx,
                created_at: "",
              }))}
              projectTitle={title || "Untitled Project"}
            />
          )}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs text-accent-sky">
              <span>{projectType}</span>
              <span>•</span>
              <span>{status}</span>
            </div>
            <h2 className="text-3xl font-bold text-text-main">{title || "Untitled Project"}</h2>
            <p className="text-base text-text-muted">{tagline || "Short project tagline"}</p>
            <div className="prose prose-invert max-w-none whitespace-pre-wrap text-sm text-text-main pt-2">
              {description || "Project overview will appear here."}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          ref={errorRef}
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p>{error}</p>
            {Object.keys(fieldErrors).length > 1 && (
              <ul className="list-disc pl-4 text-xs space-y-0.5">
                {Object.entries(fieldErrors).map(([field, messages]) =>
                  messages?.[0] ? (
                    <li key={field}>
                      <strong className="font-medium">{FIELD_LABELS[field] || field}:</strong>{" "}
                      {messages[0]}
                    </li>
                  ) : null
                )}
              </ul>
            )}
          </div>
        </div>
      )}
      {savedMsg && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Basic Details */}
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-text-main">Basic Details</h2>
          <p className="text-xs text-text-muted">GitHub repositories and live demos are completely optional.</p>
        </div>

        <div>
          <Label htmlFor="proj-title">Project title *</Label>
          <Input
            id="proj-title"
            required
            value={title}
            className={fieldErrClass("title")}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            placeholder="PulmoAI — Lung Opacity Classifier"
          />
          {getFieldError("title") && (
            <p className="mt-1 text-xs text-error">{getFieldError("title")}</p>
          )}
        </div>

        <div>
          <Label htmlFor="proj-tagline">Short tagline *</Label>
          <Input
            id="proj-tagline"
            required
            value={tagline}
            className={fieldErrClass("tagline")}
            onChange={(e) => {
              setTagline(e.target.value);
              clearFieldError("tagline");
            }}
            placeholder="Real-time Grad-CAM X-ray analysis built by biomedical & CS students."
          />
          {getFieldError("tagline") && (
            <p className="mt-1 text-xs text-error">{getFieldError("tagline")}</p>
          )}
        </div>

        <div>
          <Label>Cover image</Label>
          <ImageUpload
            bucket="project-media"
            userId={userId}
            value={coverImageUrl}
            onChange={(val) => {
              setCoverImageUrl(val);
              clearFieldError("cover_image_url");
            }}
            label="Upload cover image (16:9 recommended)"
          />
          {getFieldError("cover_image_url") && (
            <p className="mt-1 text-xs text-error">{getFieldError("cover_image_url")}</p>
          )}
        </div>

        <div className="border-t border-border-subtle pt-5">
          <MultiImageUpload
            bucket="project-media"
            userId={userId}
            items={gallery}
            onChange={(next) => {
              setGallery(next);
              clearFieldError("gallery_urls");
            }}
            coverImageUrl={coverImageUrl}
            onSetCover={(url) => {
              setCoverImageUrl(url);
              clearFieldError("cover_image_url");
            }}
            maxImages={12}
            projectTitle={title}
          />
          {getFieldError("gallery_urls") && (
            <p className="mt-2 text-xs text-error">{getFieldError("gallery_urls")}</p>
          )}
        </div>

        <div className="border-t border-border-subtle pt-5">
          <Label>Hardware / Project Demo Video (optional)</Label>
          <VideoUpload
            userId={userId}
            value={videoUrl}
            onChange={(val) => {
              setVideoUrl(val);
              clearFieldError("video_url");
            }}
          />
          {getFieldError("video_url") && (
            <p className="mt-1 text-xs text-error">{getFieldError("video_url")}</p>
          )}
        </div>
      </section>

      {/* Classification */}
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-text-main">Classification &amp; Visibility</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="proj-cat">Category</Label>
            <Select
              id="proj-cat"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="proj-type">Project type</Label>
            <Select
              id="proj-type"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="proj-status">Project status</Label>
            <Select
              id="proj-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="proj-vis">Visibility</Label>
            <Select
              id="proj-vis"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "unlisted" | "private")}
            >
              {PROJECT_VISIBILITIES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label} — {v.description}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="proj-academic">Academic context (optional)</Label>
            <Input
              id="proj-academic"
              value={academicContext}
              onChange={(e) => setAcademicContext(e.target.value)}
              placeholder="e.g., 6th Semester Mini Project / Smart India Hackathon 2026"
            />
          </div>
          <div>
            <Label htmlFor="proj-achieve">Participation &amp; achievements (optional)</Label>
            <Input
              id="proj-achieve"
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              placeholder="e.g., 1st Place — National Innovation Hackathon"
            />
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-text-main">Problem, Solution &amp; Architecture</h2>
        <div>
          <Label htmlFor="proj-desc">Project overview / description *</Label>
          <Textarea
            id="proj-desc"
            required
            rows={5}
            value={description}
            className={fieldErrClass("description")}
            onChange={(e) => {
              setDescription(e.target.value);
              clearFieldError("description");
            }}
            placeholder="Describe what you built, why it matters, and the core outcomes..."
          />
          {getFieldError("description") && (
            <p className="mt-1 text-xs text-error">{getFieldError("description")}</p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="proj-problem">Problem statement</Label>
            <Textarea
              id="proj-problem"
              rows={4}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="What technical or real-world problem does this solve?"
            />
          </div>
          <div>
            <Label htmlFor="proj-solution">Proposed solution</Label>
            <Textarea
              id="proj-solution"
              rows={4}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder="How does your project address that problem?"
            />
          </div>
          <div>
            <Label htmlFor="proj-audience">Target audience</Label>
            <Textarea
              id="proj-audience"
              rows={3}
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Who benefits from this project?"
            />
          </div>
          <div>
            <Label htmlFor="proj-features">Key features</Label>
            <Textarea
              id="proj-features"
              rows={3}
              value={features}
              onChange={(e) => setFeatures(e.target.value)}
              placeholder="List major capabilities, one per line..."
            />
          </div>
        </div>
        <div>
          <Label htmlFor="proj-how">How it works</Label>
          <Textarea
            id="proj-how"
            rows={4}
            value={howItWorks}
            onChange={(e) => setHowItWorks(e.target.value)}
            placeholder="Walk through system architecture, pipelines, hardware wiring, or algorithms..."
          />
        </div>
      </section>

      {/* Technologies */}
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-text-main">Technologies Used</h2>
        {technologies.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {technologies.map((tech) => {
              const active = selectedTechIds.includes(tech.id);
              return (
                <button
                  key={tech.id}
                  type="button"
                  onClick={() => toggleTech(tech.id)}
                  className={`rounded-md border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer ${
                    active
                      ? "border-accent bg-accent text-accent-fg font-medium"
                      : "border-border-main bg-bg-secondary text-text-muted hover:text-text-main"
                  }`}
                >
                  {tech.name}
                </button>
              );
            })}
          </div>
        )}
        <div>
          <Label htmlFor="proj-custom-tech">Add additional technologies (comma separated)</Label>
          <Input
            id="proj-custom-tech"
            value={customTechs}
            onChange={(e) => setCustomTechs(e.target.value)}
            placeholder="LoRaWAN, KiCad, YOLOv8"
          />
        </div>
      </section>

      {/* Links & Gallery */}
      <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-text-main">External Links (All Optional)</h2>
          <p className="text-xs text-text-muted">You can publish even without a GitHub repo or live link.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="proj-gh">GitHub repository</Label>
            <Input id="proj-gh" type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div>
            <Label htmlFor="proj-demo">Live demo URL</Label>
            <Input id="proj-demo" type="url" value={demoUrl} onChange={(e) => setDemoUrl(e.target.value)} placeholder="https://your-demo.app" />
          </div>
          <div>
            <Label htmlFor="proj-doc">Documentation URL</Label>
            <Input id="proj-doc" type="url" value={documentationUrl} onChange={(e) => setDocumentationUrl(e.target.value)} placeholder="https://docs..." />
          </div>
          <div>
            <Label htmlFor="proj-paper">Research paper URL</Label>
            <Input id="proj-paper" type="url" value={paperUrl} onChange={(e) => setPaperUrl(e.target.value)} placeholder="https://arxiv.org/..." />
          </div>
        </div>
      </section>

      {/* Collaborator Invitations (at bottom while adding a project) */}
      {mode === "create" && (
        <section className="rounded-xl border border-border-main bg-bg-card p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-text-main">
              Invite Collaborators (Optional)
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">
              Add teammates by username or email. Invitations are sent automatically right after your project is saved or published.
            </p>
          </div>

          {collabError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{collabError}</span>
            </div>
          )}

          <div className="space-y-4 rounded-xl border border-border-subtle bg-bg-secondary/50 p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="new-contrib-id">Collaborator username or email</Label>
                <Input
                  id="new-contrib-id"
                  value={collabIdentifier}
                  onChange={(e) => {
                    setCollabIdentifier(e.target.value);
                    if (collabError) setCollabError(null);
                  }}
                  placeholder="@aarav-dev or email@example.com"
                />
              </div>
              <div>
                <Label htmlFor="new-contrib-role">Contributor role</Label>
                <Select
                  id="new-contrib-role"
                  value={collabRole}
                  onChange={(e) => setCollabRole(e.target.value)}
                >
                  {CONTRIBUTOR_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div>
              <Label htmlFor="new-contrib-desc">Contribution description</Label>
              <Textarea
                id="new-contrib-desc"
                rows={2}
                value={collabDescription}
                onChange={(e) => {
                  setCollabDescription(e.target.value);
                  if (collabError) setCollabError(null);
                }}
                placeholder="e.g., Designed the PCB layout and wrote ESP32 MQTT firmware."
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddPendingInvite}
            >
              <UserPlus className="h-4 w-4" />
              Add Collaborator Invite
            </Button>
          </div>

          {pendingInvites.length > 0 && (
            <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
              {pendingInvites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium text-text-main">
                        {invite.identifier}
                      </p>
                      <Badge variant="sky">{invite.role}</Badge>
                      <Badge variant="warning">Sends on save</Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-text-muted">
                      {invite.contribution_description}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove collaborator invite"
                    onClick={() => handleRemovePendingInvite(invite.id)}
                  >
                    <Trash2 className="h-4 w-4 text-text-subtle hover:text-error" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Action Bar */}
      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-main bg-bg-card/95 p-4 shadow-xl backdrop-blur-md">
        <Button variant="outline" size="sm" onClick={() => setPreviewMode(true)}>
          <Eye className="h-4 w-4" />
          Preview
        </Button>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" disabled={loading} onClick={() => submitProject(true)}>
            {loading && submitState === "draft" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving draft...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save as Draft
              </>
            )}
          </Button>
          <Button disabled={loading} onClick={() => submitProject(false)}>
            {loading && submitState !== "draft" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {submitState === "inviting"
                  ? "Sending invites..."
                  : submitState === "redirecting"
                  ? "Opening project..."
                  : "Publishing..."}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {mode === "create" ? "Publish Project" : "Save & Publish"}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
