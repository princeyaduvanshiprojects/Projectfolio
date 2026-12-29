"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Pencil, Reply, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button, buttonClasses } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { ReportDialog } from "./report-dialog";
import {
  addCommentAction,
  deleteCommentAction,
  updateCommentAction,
} from "@/lib/actions/community";
import { formatRelativeTime } from "@/lib/utils";
import type { CommentItem } from "@/lib/types";

interface CommentSectionProps {
  projectId: string;
  projectSlug: string;
  comments: CommentItem[];
  currentUserId?: string | null;
  projectOwnerId: string;
}

export function CommentSection({
  projectId,
  projectSlug,
  comments,
  currentUserId,
  projectOwnerId,
}: CommentSectionProps) {
  const router = useRouter();
  const [content, setContent] = React.useState("");
  const [replyToId, setReplyToId] = React.useState<string | null>(null);
  const [replyContent, setReplyContent] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editText, setEditText] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const roots = comments.filter((c) => !c.parent_id);
  const repliesMap = new Map<string, CommentItem[]>();
  comments
    .filter((c) => c.parent_id)
    .forEach((r) => {
      const list = repliesMap.get(r.parent_id!) || [];
      list.push(r);
      repliesMap.set(r.parent_id!, list);
    });

  async function handlePostRoot(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    await addCommentAction({ project_id: projectId, parent_id: null, content });
    setContent("");
    setBusy(false);
    router.refresh();
  }

  async function handleReply(parentId: string) {
    if (!replyContent.trim()) return;
    setBusy(true);
    await addCommentAction({
      project_id: projectId,
      parent_id: parentId,
      content: replyContent,
    });
    setReplyContent("");
    setReplyToId(null);
    setBusy(false);
    router.refresh();
  }

  async function handleSaveEdit(commentId: string) {
    if (!editText.trim()) return;
    setBusy(true);
    await updateCommentAction(commentId, editText, projectSlug);
    setEditingId(null);
    setEditText("");
    setBusy(false);
    router.refresh();
  }

  async function handleDelete(commentId: string) {
    if (!window.confirm("Delete this comment?")) return;
    await deleteCommentAction(commentId, projectSlug);
    router.refresh();
  }

  function renderComment(comment: CommentItem, isReply = false) {
    const canDelete =
      comment.user_id === currentUserId || currentUserId === projectOwnerId;
    const isAuthor = comment.user_id === currentUserId;
    const replies = repliesMap.get(comment.id) || [];

    return (
      <div
        key={comment.id}
        className={isReply ? "ml-10 mt-3 border-l-2 border-border-subtle pl-4" : ""}
      >
        <div className="rounded-xl border border-border-subtle bg-bg-secondary/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Avatar
                src={comment.author?.avatar_url}
                name={comment.author?.full_name}
                size="xs"
              />
              <Link
                href={comment.author ? `/u/${comment.author.username}` : "#"}
                className="text-xs font-semibold text-text-main hover:text-accent"
              >
                {comment.author?.full_name || "Student"}
              </Link>
              <span className="text-[11px] text-text-subtle">
                {formatRelativeTime(comment.created_at)}
              </span>
            </div>
          </div>

          {editingId === comment.id ? (
            <div className="space-y-2">
              <Textarea
                rows={2}
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
              />
              <div className="flex gap-2">
                <Button size="sm" disabled={busy} onClick={() => handleSaveEdit(comment.id)}>
                  Save
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-text-main whitespace-pre-wrap">{comment.content}</p>
          )}

          <div className="flex items-center gap-4 text-xs text-text-subtle">
            {currentUserId && !isReply && (
              <button
                type="button"
                onClick={() => {
                  setReplyToId(replyToId === comment.id ? null : comment.id);
                  setReplyContent("");
                }}
                className="inline-flex items-center gap-1 hover:text-text-main cursor-pointer"
              >
                <Reply className="h-3.5 w-3.5" /> Reply
              </button>
            )}
            {isAuthor && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(comment.id);
                  setEditText(comment.content);
                }}
                className="inline-flex items-center gap-1 hover:text-text-main cursor-pointer"
              >
                <Pencil className="h-3 w-3" /> Edit
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={() => handleDelete(comment.id)}
                className="inline-flex items-center gap-1 hover:text-error cursor-pointer"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            )}
            {!isAuthor && (
              <ReportDialog
                targetType="comment"
                targetId={comment.id}
                isAuthenticated={Boolean(currentUserId)}
                compact
              />
            )}
          </div>
        </div>

        {replyToId === comment.id && (
          <div className="ml-10 mt-2 space-y-2">
            <Textarea
              rows={2}
              placeholder="Write a reply..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" disabled={busy} onClick={() => handleReply(comment.id)}>
                Post Reply
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setReplyToId(null)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {replies.map((reply) => renderComment(reply, true))}
      </div>
    );
  }

  return (
    <section id="comments" className="space-y-6 rounded-2xl border border-border-main bg-bg-card p-6">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-5 w-5 text-accent-sky" />
        <h2 className="text-xl font-bold text-text-main">
          Discussion ({comments.length})
        </h2>
      </div>

      {currentUserId ? (
        <form onSubmit={handlePostRoot} className="space-y-3">
          <Textarea
            rows={3}
            placeholder="Ask a technical question, suggest an improvement, or congratulate the team..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={busy || !content.trim()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Post Comment
          </Button>
        </form>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-bg-secondary/50 p-4">
          <p className="text-sm text-text-muted">Sign in to join the project discussion.</p>
          <Link href="/login" className={buttonClasses("primary", "sm")}>
            Log In
          </Link>
        </div>
      )}

      <div className="space-y-4">
        {roots.length === 0 ? (
          <p className="py-4 text-center text-sm text-text-muted">
            No comments yet. Start the conversation!
          </p>
        ) : (
          roots.map((c) => renderComment(c))
        )}
      </div>
    </section>
  );
}
