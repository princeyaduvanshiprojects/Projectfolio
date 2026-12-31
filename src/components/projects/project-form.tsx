"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ImageUpload } from "./image-upload";
import { MultiImageUpload, type ReferenceImageItem } from "./multi-image-upload";
import { VideoUpload } from "./video-upload";
import {
  PROJECT_STATUSES,
  PROJECT_TYPES,
  PROJECT_VISIBILITIES,
} from "@/lib/constants";
import { createProjectAction, updateProjectAction } from "@/lib/actions/projects";
import { slugify } from "@/lib/utils";
import type { Category, Project, Technology } from "@/lib/types";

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
  const [slug, setSlug] = React.useState(initialProject?.slug || "");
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
  const [submitState, setSubmitState] = React.useState<"idle" | "draft" | "publish" | "redirecting">("idle");
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [savedMsg, setSavedMsg] = React.useState<string | null>(null);
  const errorRef = React.useRef<HTMLDivElement>(null);

  const FIELD_LABELS: Record<string, string> = {
    title: "Project title",
    slug: "URL slug",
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

  async function submitProject(isDraft: boolean) {
    if (loading) return;
    setError(null);
    setFieldErrors({});
    setSavedMsg(null);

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

    setLoading(true);
    setSubmitState(isDraft ? "draft" : "publish");

    const payload = {
      title: trimmedTitle,
      slug: slug ? slugify(slug) : undefined,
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

    if (mode === "create" && res.data) {
      setSubmitState("redirecting");
      const target = isDraft
        ? `/dashboard/projects/${res.data.id}/edit`
        : `/projects/${res.data.slug}`;
      router.push(target);
      return;
    }

    setLoading(false);
    setSubmitState("idle");
    setSavedMsg(isDraft ? "Draft saved." : "Project published and updated.");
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
        <div className="rounded-2xl border border-border-main bg-bg-card overflow-hidden">
          {coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverImageUrl} alt={title} className="w-full max-h-[380px] object-cover" />
          )}
          <div className="p-6 sm:p-8 space-y-4">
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
            {gallery.length > 0 && (
              <div className="space-y-3 border-t border-border-subtle pt-5">
                <h3 className="text-sm font-semibold text-text-main">
                  Reference Images ({gallery.length})
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {gallery.map((item, idx) => (
                    <figure
                      key={`${item.url}-${idx}`}
                      className="overflow-hidden rounded-xl border border-border-main bg-bg-secondary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.alt_text || `${title || "Project"} reference ${idx + 1}`}
                        className="aspect-[16/10] w-full object-cover"
                      />
                      {item.alt_text && (
                        <figcaption className="border-t border-border-subtle px-3 py-1.5 text-xs text-text-muted">
                          {item.alt_text}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </div>
            )}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <Label htmlFor="proj-slug">URL slug (optional)</Label>
            <Input
              id="proj-slug"
              value={slug}
              className={fieldErrClass("slug")}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                clearFieldError("slug");
              }}
              placeholder={slugify(title) || "pulmo-ai-classifier"}
            />
            {getFieldError("slug") && (
              <p className="mt-1 text-xs text-error">{getFieldError("slug")}</p>
            )}
          </div>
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
          <div className="sm:col-span-2">
            <Label>Hardware / Project Demo Video (optional)</Label>
            <VideoUpload
              userId={userId}
              value={videoUrl}
              onChange={setVideoUrl}
            />
          </div>
        </div>
      </section>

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
                {submitState === "redirecting" ? "Opening project..." : "Publishing..."}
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
