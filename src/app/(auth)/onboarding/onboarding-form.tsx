"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CheckCircle2, GraduationCap, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { completeOnboardingAction } from "@/lib/actions/auth";
import { ACADEMIC_YEARS } from "@/lib/constants";
import type { Profile } from "@/lib/types";

interface OnboardingFormProps {
  profile: Profile | null;
  educationPrograms: string[];
  nextPath?: string;
}

export function OnboardingForm({
  profile,
  educationPrograms,
  nextPath = "/dashboard",
}: OnboardingFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = React.useState(profile?.full_name || "");
  const [username, setUsername] = React.useState(profile?.username || "");
  const [education, setEducation] = React.useState(profile?.education || educationPrograms[0] || "B.Tech");
  const [institution, setInstitution] = React.useState(profile?.institution || "");
  const [specialization, setSpecialization] = React.useState(profile?.specialization || "");
  const [academicYear, setAcademicYear] = React.useState(profile?.academic_year || ACADEMIC_YEARS[2]);
  const [graduationYear, setGraduationYear] = React.useState(
    String(profile?.graduation_year || new Date().getFullYear() + 1)
  );
  const [headline, setHeadline] = React.useState(profile?.headline || "");
  const [bio, setBio] = React.useState(profile?.bio || "");
  const [location, setLocation] = React.useState(profile?.location || "");
  const [skills, setSkills] = React.useState((profile?.skills || []).join(", "));
  const [acceptTerms, setAcceptTerms] = React.useState(Boolean(profile?.terms_accepted_at));
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string[]>>({});
  const [loading, setLoading] = React.useState(false);
  const [redirecting, setRedirecting] = React.useState(false);
  const submittingRef = React.useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || loading || redirecting) return;
    setError(null);
    setFieldErrors({});
    submittingRef.current = true;
    setLoading(true);
    try {
      const res = await completeOnboardingAction({
        full_name: fullName.trim(),
        username: username.trim(),
        education,
        institution: institution.trim(),
        specialization: specialization.trim(),
        academic_year: academicYear,
        graduation_year: Number(graduationYear),
        headline: headline.trim(),
        bio: bio.trim(),
        location: location.trim(),
        skills,
        accept_terms: acceptTerms,
      });

      if (!res.ok) {
        setError(res.error || "Could not complete onboarding.");
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      setRedirecting(true);
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Network error while saving your profile. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-2 rounded-lg border border-accent-sky/25 bg-accent-sky/10 p-3 text-xs text-accent-sky">
        <GraduationCap className="h-4 w-4 shrink-0" />
        <span>
          Complete your profile so collaborators and reviewers can discover your background and builds.
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {redirecting && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            {nextPath !== "/dashboard"
              ? "Profile saved! Continuing..."
              : "Profile saved! Taking you to your dashboard..."}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="onb-name">Full name</Label>
          <Input
            id="onb-name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Priya Nair"
            aria-invalid={Boolean(fieldErrors.full_name)}
          />
          {fieldErrors.full_name?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.full_name[0]}</p>
          )}
        </div>
        <div>
          <Label htmlFor="onb-username">Unique username</Label>
          <Input
            id="onb-username"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
            placeholder="priya-nair"
            aria-invalid={Boolean(fieldErrors.username)}
          />
          {fieldErrors.username?.[0] && (
            <p className="mt-1 text-xs text-error">{fieldErrors.username[0]}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="onb-education">Academic qualification</Label>
          <Select
            id="onb-education"
            value={education}
            onChange={(e) => setEducation(e.target.value)}
          >
            {educationPrograms.map((prog) => (
              <option key={prog} value={prog}>
                {prog}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="onb-spec">Branch / Specialization</Label>
          <Input
            id="onb-spec"
            required
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            placeholder="Computer Science & Engineering"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="onb-inst">College / University</Label>
        <Input
          id="onb-inst"
          required
          value={institution}
          onChange={(e) => setInstitution(e.target.value)}
          placeholder="National Institute of Technology"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="onb-year">Current academic year</Label>
          <Select
            id="onb-year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
          >
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="onb-grad">Expected graduation year</Label>
          <Input
            id="onb-grad"
            type="number"
            min={1990}
            max={2036}
            required
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="onb-headline">Technical headline (optional)</Label>
        <Input
          id="onb-headline"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="Full-Stack & Embedded Systems Builder"
        />
      </div>

      <div>
        <Label htmlFor="onb-skills">Core skills (comma separated, optional)</Label>
        <Input
          id="onb-skills"
          value={skills}
          onChange={(e) => setSkills(e.target.value)}
          placeholder="TypeScript, Next.js, Python, ESP32"
        />
      </div>

      <div>
        <Label htmlFor="onb-bio">Short bio (optional)</Label>
        <Textarea
          id="onb-bio"
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Share what kinds of systems or projects you enjoy building..."
        />
      </div>

      <div>
        <Label htmlFor="onb-location">Location (optional)</Label>
        <Input
          id="onb-location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Bengaluru, India"
        />
      </div>

      <div>
        <label className="flex items-start gap-2.5 text-xs text-text-muted cursor-pointer">
          <input
            type="checkbox"
            required
            checked={acceptTerms}
            onChange={(e) => setAcceptTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border-main accent-accent"
          />
          <span>
            I confirm that the profile information above is accurate and accept the ProjectFolio Terms &amp; Community Guidelines.
          </span>
        </label>
        {fieldErrors.accept_terms?.[0] && (
          <p className="mt-1 text-xs text-error">{fieldErrors.accept_terms[0]}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={loading || redirecting}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Saving profile...
          </>
        ) : redirecting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Opening dashboard...
          </>
        ) : (
          <>
            Enter ProjectFolio
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
