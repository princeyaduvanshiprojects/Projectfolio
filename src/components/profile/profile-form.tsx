"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { ImageUpload } from "@/components/projects/image-upload";
import { deleteAccountAction, updateProfileAction } from "@/lib/actions/auth";
import { ACADEMIC_YEARS, DEFAULT_ACADEMIC_PROGRAMS } from "@/lib/constants";
import type { Profile } from "@/lib/types";

interface ProfileFormProps {
  profile: Profile;
}

export function ProfileForm({ profile }: ProfileFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(profile.full_name || "");
  const [username, setUsername] = React.useState(profile.username || "");
  const [headline, setHeadline] = React.useState(profile.headline || "");
  const [bio, setBio] = React.useState(profile.bio || "");
  const [avatarUrl, setAvatarUrl] = React.useState(profile.avatar_url || "");
  const [education, setEducation] = React.useState(profile.education || DEFAULT_ACADEMIC_PROGRAMS[0]);
  const [institution, setInstitution] = React.useState(profile.institution || "");
  const [specialization, setSpecialization] = React.useState(profile.specialization || "");
  const [academicYear, setAcademicYear] = React.useState(profile.academic_year || ACADEMIC_YEARS[0]);
  const [graduationYear, setGraduationYear] = React.useState(
    String(profile.graduation_year || new Date().getFullYear() + 1)
  );
  const [location, setLocation] = React.useState(profile.location || "");
  const [skillsText, setSkillsText] = React.useState((profile.skills || []).join(", "));
  const [interestsText, setInterestsText] = React.useState((profile.interests || []).join(", "));
  const [githubUrl, setGithubUrl] = React.useState(profile.github_url || "");
  const [linkedinUrl, setLinkedinUrl] = React.useState(profile.linkedin_url || "");
  const [instagramUrl, setInstagramUrl] = React.useState(profile.instagram_url || "");
  const [twitterUrl, setTwitterUrl] = React.useState(profile.twitter_url || "");
  const [youtubeUrl, setYoutubeUrl] = React.useState(profile.youtube_url || "");
  const [websiteUrl, setWebsiteUrl] = React.useState(profile.website_url || "");
  const [contactEmail, setContactEmail] = React.useState(profile.contact_email || "");
  const [whatsappNumber, setWhatsappNumber] = React.useState(profile.whatsapp_number || "");
  const [visibility, setVisibility] = React.useState<"public" | "private">(profile.visibility || "public");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [saved, setSaved] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState("");
  const errorRef = React.useRef<HTMLDivElement>(null);

  const FIELD_LABELS: Record<string, string> = {
    full_name: "Full name",
    username: "Username",
    headline: "Professional headline",
    bio: "Biography",
    avatar_url: "Profile photograph URL",
    education: "Qualification",
    institution: "Institution",
    specialization: "Specialization",
    academic_year: "Academic year",
    graduation_year: "Graduation year",
    location: "Location",
    skills: "Technical skills",
    interests: "Interests",
    github_url: "GitHub URL",
    linkedin_url: "LinkedIn URL",
    instagram_url: "Instagram URL",
    twitter_url: "X / Twitter URL",
    youtube_url: "YouTube URL",
    website_url: "Personal website URL",
    contact_email: "Public collaboration email",
    whatsapp_number: "WhatsApp number or link",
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    setSaved(false);
    setLoading(true);
    const res = await updateProfileAction({
      full_name: fullName,
      username,
      headline,
      bio,
      avatar_url: avatarUrl,
      education,
      institution,
      specialization,
      academic_year: academicYear,
      graduation_year: graduationYear ? Number(graduationYear) : undefined,
      location,
      skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
      interests: interestsText.split(",").map((s) => s.trim()).filter(Boolean),
      github_url: githubUrl,
      linkedin_url: linkedinUrl,
      instagram_url: instagramUrl,
      twitter_url: twitterUrl,
      youtube_url: youtubeUrl,
      website_url: websiteUrl,
      contact_email: contactEmail,
      whatsapp_number: whatsappNumber,
      visibility,
    });
    setLoading(false);
    if (!res.ok) {
      if (res.fieldErrors) {
        setFieldErrors(res.fieldErrors);
      }
      setError(res.error || "Failed to update profile.");
      requestAnimationFrame(() => {
        errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    setSaved(true);
    router.refresh();
  }

  async function handleDeleteAccount() {
    if (confirmDelete !== profile.username) return;
    setLoading(true);
    const res = await deleteAccountAction();
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Unable to delete account.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="space-y-6 rounded-xl border border-border-main bg-bg-card p-6">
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
        {saved && (
          <div role="status" className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Profile saved successfully.</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="md:col-span-1">
            <Label>Profile photograph</Label>
            <ImageUpload
              bucket="avatars"
              userId={profile.id}
              value={avatarUrl}
              onChange={(val) => {
                setAvatarUrl(val);
                clearFieldError("avatar_url");
              }}
              label="Upload avatar"
              aspectClass="aspect-square"
            />
            {getFieldError("avatar_url") && (
              <p className="mt-1 text-xs text-error">{getFieldError("avatar_url")}</p>
            )}
          </div>

          <div className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-name">Full name</Label>
                <Input
                  id="prof-name"
                  required
                  value={fullName}
                  className={fieldErrClass("full_name")}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError("full_name");
                  }}
                />
                {getFieldError("full_name") && (
                  <p className="mt-1 text-xs text-error">{getFieldError("full_name")}</p>
                )}
              </div>
              <div>
                <Label htmlFor="prof-username">Username</Label>
                <Input
                  id="prof-username"
                  required
                  value={username}
                  className={fieldErrClass("username")}
                  onChange={(e) => {
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
                    clearFieldError("username");
                  }}
                />
                {getFieldError("username") && (
                  <p className="mt-1 text-xs text-error">{getFieldError("username")}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="prof-headline">Professional headline</Label>
                <span className={`text-[11px] tabular-nums ${headline.length > 220 ? "text-error" : "text-text-subtle"}`}>
                  {headline.length} / 220
                </span>
              </div>
              <Input
                id="prof-headline"
                value={headline}
                className={fieldErrClass("headline")}
                onChange={(e) => {
                  setHeadline(e.target.value);
                  clearFieldError("headline");
                }}
                placeholder="B.Tech CSE · Systems & AI Developer"
              />
              {getFieldError("headline") && (
                <p className="mt-1 text-xs text-error">{getFieldError("headline")}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="prof-bio">Biography</Label>
                <span className={`text-[11px] tabular-nums ${bio.length > 1500 ? "text-error" : "text-text-subtle"}`}>
                  {bio.length} / 1500
                </span>
              </div>
              <Textarea
                id="prof-bio"
                rows={4}
                value={bio}
                className={fieldErrClass("bio")}
                onChange={(e) => {
                  setBio(e.target.value);
                  clearFieldError("bio");
                }}
                placeholder="Tell fellow builders what you're working on, learning, and researching."
              />
              {getFieldError("bio") && (
                <p className="mt-1 text-xs text-error">{getFieldError("bio")}</p>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-6 space-y-4">
          <h3 className="text-sm font-semibold text-text-main">Academic Information</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-edu">Qualification</Label>
              <Select
                id="prof-edu"
                value={education}
                className={fieldErrClass("education")}
                onChange={(e) => {
                  setEducation(e.target.value);
                  clearFieldError("education");
                }}
              >
                {DEFAULT_ACADEMIC_PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
              {getFieldError("education") && (
                <p className="mt-1 text-xs text-error">{getFieldError("education")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-inst">Institution</Label>
              <Input
                id="prof-inst"
                required
                value={institution}
                className={fieldErrClass("institution")}
                onChange={(e) => {
                  setInstitution(e.target.value);
                  clearFieldError("institution");
                }}
              />
              {getFieldError("institution") && (
                <p className="mt-1 text-xs text-error">{getFieldError("institution")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-spec">Specialization / Branch</Label>
              <Input
                id="prof-spec"
                value={specialization}
                className={fieldErrClass("specialization")}
                onChange={(e) => {
                  setSpecialization(e.target.value);
                  clearFieldError("specialization");
                }}
              />
              {getFieldError("specialization") && (
                <p className="mt-1 text-xs text-error">{getFieldError("specialization")}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="prof-yr">Academic year</Label>
                <Select
                  id="prof-yr"
                  value={academicYear}
                  onChange={(e) => {
                    setAcademicYear(e.target.value);
                    clearFieldError("academic_year");
                  }}
                >
                  {ACADEMIC_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="prof-grad">Grad year</Label>
                <Input
                  id="prof-grad"
                  type="number"
                  min={1990}
                  max={2036}
                  value={graduationYear}
                  className={fieldErrClass("graduation_year")}
                  onChange={(e) => {
                    setGraduationYear(e.target.value);
                    clearFieldError("graduation_year");
                  }}
                />
                {getFieldError("graduation_year") && (
                  <p className="mt-1 text-xs text-error">{getFieldError("graduation_year")}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-6 space-y-4">
          <h3 className="text-sm font-semibold text-text-main">Skills, Location &amp; Links</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-skills">Technical skills (comma separated)</Label>
              <Input
                id="prof-skills"
                value={skillsText}
                className={fieldErrClass("skills")}
                onChange={(e) => {
                  setSkillsText(e.target.value);
                  clearFieldError("skills");
                }}
                placeholder="React, Python, PyTorch, Docker"
              />
              {getFieldError("skills") && (
                <p className="mt-1 text-xs text-error">{getFieldError("skills")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-interests">Interests (comma separated)</Label>
              <Input
                id="prof-interests"
                value={interestsText}
                className={fieldErrClass("interests")}
                onChange={(e) => {
                  setInterestsText(e.target.value);
                  clearFieldError("interests");
                }}
                placeholder="Edge AI, Distributed Systems"
              />
              {getFieldError("interests") && (
                <p className="mt-1 text-xs text-error">{getFieldError("interests")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-location">Location</Label>
              <Input
                id="prof-location"
                value={location}
                className={fieldErrClass("location")}
                onChange={(e) => {
                  setLocation(e.target.value);
                  clearFieldError("location");
                }}
                placeholder="City, Country"
              />
              {getFieldError("location") && (
                <p className="mt-1 text-xs text-error">{getFieldError("location")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-vis">Profile visibility</Label>
              <Select
                id="prof-vis"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as "public" | "private")}
              >
                <option value="public">Public (discoverable by everyone)</option>
                <option value="private">Private (hidden from discovery)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="prof-gh">GitHub URL</Label>
              <Input
                id="prof-gh"
                type="url"
                value={githubUrl}
                className={fieldErrClass("github_url")}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  clearFieldError("github_url");
                }}
                placeholder="https://github.com/username"
              />
              {getFieldError("github_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("github_url")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-li">LinkedIn URL</Label>
              <Input
                id="prof-li"
                type="url"
                value={linkedinUrl}
                className={fieldErrClass("linkedin_url")}
                onChange={(e) => {
                  setLinkedinUrl(e.target.value);
                  clearFieldError("linkedin_url");
                }}
                placeholder="https://linkedin.com/in/username"
              />
              {getFieldError("linkedin_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("linkedin_url")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-ig">Instagram URL (optional)</Label>
              <Input
                id="prof-ig"
                type="url"
                value={instagramUrl}
                className={fieldErrClass("instagram_url")}
                onChange={(e) => {
                  setInstagramUrl(e.target.value);
                  clearFieldError("instagram_url");
                }}
                placeholder="https://instagram.com/username"
              />
              {getFieldError("instagram_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("instagram_url")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-x">X / Twitter URL (optional)</Label>
              <Input
                id="prof-x"
                type="url"
                value={twitterUrl}
                className={fieldErrClass("twitter_url")}
                onChange={(e) => {
                  setTwitterUrl(e.target.value);
                  clearFieldError("twitter_url");
                }}
                placeholder="https://x.com/username"
              />
              {getFieldError("twitter_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("twitter_url")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-yt">YouTube URL (optional)</Label>
              <Input
                id="prof-yt"
                type="url"
                value={youtubeUrl}
                className={fieldErrClass("youtube_url")}
                onChange={(e) => {
                  setYoutubeUrl(e.target.value);
                  clearFieldError("youtube_url");
                }}
                placeholder="https://youtube.com/@channel"
              />
              {getFieldError("youtube_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("youtube_url")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-web">Personal website</Label>
              <Input
                id="prof-web"
                type="url"
                value={websiteUrl}
                className={fieldErrClass("website_url")}
                onChange={(e) => {
                  setWebsiteUrl(e.target.value);
                  clearFieldError("website_url");
                }}
                placeholder="https://yourdomain.dev"
              />
              {getFieldError("website_url") && (
                <p className="mt-1 text-xs text-error">{getFieldError("website_url")}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-collab-email">Public email (optional)</Label>
              <Input
                id="prof-collab-email"
                type="email"
                value={contactEmail}
                className={fieldErrClass("contact_email")}
                onChange={(e) => {
                  setContactEmail(e.target.value);
                  clearFieldError("contact_email");
                }}
                placeholder="you@example.com"
              />
              {getFieldError("contact_email") && (
                <p className="mt-1 text-xs text-error">{getFieldError("contact_email")}</p>
              )}
            </div>
            <div>
              <Label htmlFor="prof-whatsapp">WhatsApp number or link (optional)</Label>
              <Input
                id="prof-whatsapp"
                type="text"
                value={whatsappNumber}
                className={fieldErrClass("whatsapp_number")}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value);
                  clearFieldError("whatsapp_number");
                }}
                placeholder="+91 98765 43210 or https://wa.me/..."
              />
              {getFieldError("whatsapp_number") && (
                <p className="mt-1 text-xs text-error">{getFieldError("whatsapp_number")}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </form>

      <div className="rounded-xl border border-error/30 bg-error/5 p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-error">Danger Zone — Delete Account</h3>
          <p className="mt-1 text-sm text-text-muted">
            Permanently deletes your ProjectFolio profile, projects, reviews, bookmarks, and notifications. This cannot be undone.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Label htmlFor="confirm-delete">
              Type <code className="font-mono text-error">{profile.username}</code> to confirm
            </Label>
            <Input
              id="confirm-delete"
              value={confirmDelete}
              onChange={(e) => setConfirmDelete(e.target.value)}
              placeholder={profile.username}
            />
          </div>
          <Button
            variant="danger"
            disabled={confirmDelete !== profile.username || loading}
            onClick={handleDeleteAccount}
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </Button>
        </div>
      </div>
    </div>
  );
}
