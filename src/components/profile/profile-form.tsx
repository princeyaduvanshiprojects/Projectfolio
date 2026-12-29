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
  const [websiteUrl, setWebsiteUrl] = React.useState(profile.website_url || "");
  const [visibility, setVisibility] = React.useState<"public" | "private">(profile.visibility || "public");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
      website_url: websiteUrl,
      visibility,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "Failed to update profile.");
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
          <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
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
              onChange={setAvatarUrl}
              label="Upload avatar"
              aspectClass="aspect-square"
            />
          </div>

          <div className="md:col-span-2 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="prof-name">Full name</Label>
                <Input id="prof-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="prof-username">Username</Label>
                <Input
                  id="prof-username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="prof-headline">Professional headline</Label>
              <Input
                id="prof-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="B.Tech CSE · Systems & AI Developer"
              />
            </div>

            <div>
              <Label htmlFor="prof-bio">Biography</Label>
              <Textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell fellow students what you're studying, building, and researching."
              />
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-6 space-y-4">
          <h3 className="text-sm font-semibold text-text-main">Academic Information</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-edu">Qualification</Label>
              <Select id="prof-edu" value={education} onChange={(e) => setEducation(e.target.value)}>
                {DEFAULT_ACADEMIC_PROGRAMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="prof-inst">Institution</Label>
              <Input id="prof-inst" required value={institution} onChange={(e) => setInstitution(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="prof-spec">Specialization / Branch</Label>
              <Input id="prof-spec" value={specialization} onChange={(e) => setSpecialization(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="prof-yr">Academic year</Label>
                <Select id="prof-yr" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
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
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border-subtle pt-6 space-y-4">
          <h3 className="text-sm font-semibold text-text-main">Skills, Location &amp; Links</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-skills">Technical skills (comma separated)</Label>
              <Input id="prof-skills" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="React, Python, PyTorch, Docker" />
            </div>
            <div>
              <Label htmlFor="prof-interests">Interests (comma separated)</Label>
              <Input id="prof-interests" value={interestsText} onChange={(e) => setInterestsText(e.target.value)} placeholder="Edge AI, Distributed Systems" />
            </div>
            <div>
              <Label htmlFor="prof-location">Location</Label>
              <Input id="prof-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City, Country" />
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
              <Input id="prof-gh" type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/username" />
            </div>
            <div>
              <Label htmlFor="prof-li">LinkedIn URL</Label>
              <Input id="prof-li" type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/username" />
            </div>
          </div>
          <div>
            <Label htmlFor="prof-web">Personal website</Label>
            <Input id="prof-web" type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://yourdomain.dev" />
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
