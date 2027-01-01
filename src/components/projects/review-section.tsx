"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Code2, Loader2, Sparkles, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Label, Textarea } from "@/components/ui/input";
import { StarRating } from "@/components/ui/star-rating";
import { ReportDialog } from "./report-dialog";
import { deleteReviewAction, submitReviewAction } from "@/lib/actions/community";
import { formatDate } from "@/lib/utils";
import type { Review, ReviewType } from "@/lib/types";

interface ReviewSectionProps {
  projectId: string;
  projectSlug: string;
  reviews: Review[];
  currentUserId?: string | null;
  isOwner: boolean;
}

function averageScore(list: Review[]): number {
  if (list.length === 0) return 0;
  return Number(
    (list.reduce((sum, r) => sum + (r.overall_rating || 0), 0) / list.length).toFixed(1)
  );
}

export function ReviewSection({
  projectId,
  projectSlug,
  reviews,
  currentUserId,
  isOwner,
}: ReviewSectionProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<ReviewType>("technical");
  const technicalReviews = reviews.filter((r) => r.review_type === "technical");
  const communityReviews = reviews.filter((r) => r.review_type === "community");
  const techAvg = averageScore(technicalReviews);
  const commAvg = averageScore(communityReviews);

  const initialTechExisting = technicalReviews.find((r) => r.reviewer_id === currentUserId);

  const [feedback, setFeedback] = React.useState(initialTechExisting?.feedback || "");
  const [rating, setRating] = React.useState<number>(initialTechExisting?.overall_rating || 4);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);

  const visibleReviews =
    activeTab === "technical" ? technicalReviews : communityReviews;

  const userExisting = visibleReviews.find((r) => r.reviewer_id === currentUserId);

  function handleTabChange(nextTab: ReviewType) {
    setActiveTab(nextTab);
    setError(null);
    setSuccess(null);
    const list = nextTab === "technical" ? technicalReviews : communityReviews;
    const existing = list.find((r) => r.reviewer_id === currentUserId);
    setFeedback(existing?.feedback || "");
    setRating(existing?.overall_rating || 4);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const res = await submitReviewAction({
      project_id: projectId,
      review_type: activeTab,
      overall_rating: rating,
      feedback,
    });
    setLoading(false);

    if (!res.ok) {
      setError(res.error || "Could not submit review.");
      return;
    }
    setSuccess(userExisting ? "Review updated." : "Review published.");
    router.refresh();
  }

  async function handleDelete(reviewId: string) {
    if (!window.confirm("Delete your review?")) return;
    await deleteReviewAction(reviewId, projectSlug);
    setFeedback("");
    setRating(4);
    router.refresh();
  }

  return (
    <section id="reviews" className="space-y-6 rounded-2xl border border-border-main bg-bg-card p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-text-main">Reviews &amp; Feedback</h2>
          <p className="text-xs text-text-muted mt-0.5">
            Technical and community evaluations represent peer opinions, not independent certifications.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-center">
            <p className="text-[11px] font-medium text-text-muted">Technical</p>
            <p className="text-lg font-bold text-accent-sky tabular-nums">
              {techAvg > 0 ? `${techAvg}/5` : "—"}
            </p>
            <p className="text-[10px] text-text-subtle">{technicalReviews.length} review{technicalReviews.length !== 1 ? "s" : ""}</p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-center">
            <p className="text-[11px] font-medium text-text-muted">Community</p>
            <p className="text-lg font-bold text-accent tabular-nums">
              {commAvg > 0 ? `${commAvg}/5` : "—"}
            </p>
            <p className="text-[10px] text-text-subtle">{communityReviews.length} review{communityReviews.length !== 1 ? "s" : ""}</p>
          </div>
        </div>
      </div>

      {/* Review Type Tabs */}
      <div className="flex gap-2 border-b border-border-subtle pb-3">
        <button
          type="button"
          onClick={() => handleTabChange("technical")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "technical"
              ? "bg-accent-sky/15 text-accent-sky"
              : "text-text-muted hover:bg-surface-hover"
          }`}
        >
          <Code2 className="h-4 w-4" />
          Technical Reviews ({technicalReviews.length})
        </button>
        <button
          type="button"
          onClick={() => handleTabChange("community")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "community"
              ? "bg-accent/15 text-accent"
              : "text-text-muted hover:bg-surface-hover"
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Community Reviews ({communityReviews.length})
        </button>
      </div>

      {/* Write Review Form */}
      {!currentUserId ? (
        <div className="rounded-xl border border-border-subtle bg-bg-secondary/60 p-4 flex items-center justify-between gap-4">
          <p className="text-sm text-text-muted">
            Sign in to submit a structured {activeTab} review.
          </p>
          <Link href="/login" className={buttonClasses("primary", "sm")}>
            Log In
          </Link>
        </div>
      ) : isOwner ? (
        <div className="rounded-xl border border-border-subtle bg-bg-secondary/50 p-4 text-sm text-text-muted">
          Project owners cannot submit reviews on their own projects.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border border-border-subtle bg-bg-secondary/40 p-5 space-y-4">
          <h3 className="text-sm font-semibold text-text-main">
            {userExisting
              ? `Update your ${activeTab} review`
              : `Write a ${activeTab} review`}
          </h3>
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-error/30 bg-error/10 p-3 text-xs text-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-card px-4 py-3">
            <span className="text-sm font-medium text-text-main">
              Overall Rating
            </span>
            <div className="flex items-center gap-2.5">
              <StarRating
                size="md"
                value={rating}
                label="Overall rating"
                onChange={setRating}
              />
              <span className="min-w-[2.5rem] text-right text-sm font-semibold tabular-nums text-text-main">
                {rating}/5
              </span>
            </div>
          </div>

          <div>
            <Label htmlFor="review-feedback">Constructive feedback</Label>
            <Textarea
              id="review-feedback"
              required
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={
                activeTab === "technical"
                  ? "Comment on architecture, code quality, edge cases, or documentation..."
                  : "Share thoughts on innovation, usefulness, UX, and presentation..."
              }
            />
          </div>

          <Button type="submit" size="sm" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {userExisting ? "Update Review" : "Submit Review"}
          </Button>
        </form>
      )}

      {/* Existing Reviews */}
      {visibleReviews.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-muted">
          No {activeTab} reviews yet. Be the first to share thoughtful feedback.
        </p>
      ) : (
        <div className="space-y-4">
          {visibleReviews.map((review) => (
            <div
              key={review.id}
              className="rounded-xl border border-border-subtle bg-bg-secondary/30 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={review.reviewer?.avatar_url}
                    name={review.reviewer?.full_name}
                    size="sm"
                  />
                  <div>
                    <Link
                      href={review.reviewer ? `/u/${review.reviewer.username}` : "#"}
                      className="text-sm font-semibold text-text-main hover:text-accent"
                    >
                      {review.reviewer?.full_name || "Community Reviewer"}
                    </Link>
                    <p className="text-xs text-text-subtle">
                      {review.reviewer?.institution || `@${review.reviewer?.username || "member"}`} ·{" "}
                      {formatDate(review.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StarRating value={review.overall_rating} readonly size="sm" />
                  <Badge variant={review.review_type === "technical" ? "sky" : "accent"}>
                    {review.overall_rating}/5
                  </Badge>
                </div>
              </div>

              <p className="text-sm text-text-main whitespace-pre-wrap leading-relaxed">
                {review.feedback}
              </p>

              <div className="flex items-center justify-end gap-3 pt-1">
                {review.reviewer_id === currentUserId ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(review.id)}
                    className="inline-flex items-center gap-1 text-xs text-text-subtle hover:text-error cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                ) : (
                  <ReportDialog
                    targetType="review"
                    targetId={review.id}
                    isAuthenticated={Boolean(currentUserId)}
                    compact
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
