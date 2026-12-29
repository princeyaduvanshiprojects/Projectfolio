-- ProjectFolio Phase 1: Production Security Hardening (Additive Migration)
--
-- Prerequisites:
--   Run ONCE on a database initialized with:
--     - supabase/migrations/0001_initial_schema.sql
--     - supabase/migrations/0002_rls_policies.sql
--     - supabase/migrations/0003_storage_buckets.sql
--     - supabase/seed.sql
--
-- Scope & Guarantees:
--   - Does NOT modify 0001, 0002, or 0003.
--   - Does NOT disable RLS or add any new SECURITY DEFINER helper functions.
--   - Preserves existing tables, data, and legitimate owner/admin/contributor flows.
--   - Idempotent: safe to re-run (uses CREATE OR REPLACE, IF EXISTS, IF NOT EXISTS).
--   - Wrapped in BEGIN/COMMIT for atomic apply/rollback.
--
-- Known Remaining Risk (Deferred to Phase 4):
--   - Storage buckets (`avatars`, `project-media`, `project-videos`) remain `public = TRUE`
--     because current client upload components call `getPublicUrl()` and store full URLs.
--     Media uploaded for draft or private projects is therefore accessible to anyone who
--     possesses its direct URL until the app migrates to private buckets + signed URLs.
--
-- Rollback Notes (if ever required):
--   - Drop the 6 triggers (`trg_enforce_*`) and their functions.
--   - Drop `idx_project_views_dedup_bucket` and optionally `project_views.view_bucket`.
--   - Re-apply policy definitions from `0002_rls_policies.sql` and `0003_storage_buckets.sql`.
--   - Re-apply original `increment_project_view` from `0001_initial_schema.sql`.

BEGIN;

-- ============================================================
-- 1. Trigger guards (SECURITY INVOKER — run as caller's role)
--    Checking current_user IN ('authenticated', 'anon') guarantees
--    existing SECURITY DEFINER triggers/RPCs (owned by postgres)
--    continue updating engagement counters cleanly.
-- ============================================================

-- 1a. profiles: lock identity/role/suspension, enforce one-way onboarding, block admin self-suspend
CREATE OR REPLACE FUNCTION public.enforce_profile_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Cannot change profile id' USING ERRCODE = '42501';
    END IF;
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Cannot change profile created_at' USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_admin() THEN
      IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Cannot change role' USING ERRCODE = '42501';
      END IF;
      IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended THEN
        RAISE EXCEPTION 'Cannot change suspension status' USING ERRCODE = '42501';
      END IF;
      IF OLD.onboarding_completed = TRUE AND NEW.onboarding_completed = FALSE THEN
        RAISE EXCEPTION 'Cannot revert onboarding_completed' USING ERRCODE = '42501';
      END IF;
      IF OLD.terms_accepted_at IS NOT NULL AND NEW.terms_accepted_at IS DISTINCT FROM OLD.terms_accepted_at THEN
        RAISE EXCEPTION 'Cannot modify accepted terms timestamp' USING ERRCODE = '42501';
      END IF;
    ELSIF NEW.id = auth.uid() THEN
      IF NEW.is_suspended IS DISTINCT FROM OLD.is_suspended OR NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Administrators cannot suspend or change role on their own account' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_profile_update_guard ON public.profiles;
CREATE TRIGGER trg_enforce_profile_update_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_update_guard();

-- 1b. projects: protect counters (for ALL API callers) and owner_id/is_featured (for non-admins)
CREATE OR REPLACE FUNCTION public.enforce_project_protected_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.id IS DISTINCT FROM OLD.id THEN
      RAISE EXCEPTION 'Cannot change project id' USING ERRCODE = '42501';
    END IF;
    IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Cannot change project created_at' USING ERRCODE = '42501';
    END IF;

    IF NEW.likes_count IS DISTINCT FROM OLD.likes_count
       OR NEW.bookmarks_count IS DISTINCT FROM OLD.bookmarks_count
       OR NEW.views_count IS DISTINCT FROM OLD.views_count
       OR NEW.comments_count IS DISTINCT FROM OLD.comments_count THEN
      RAISE EXCEPTION 'Project counters cannot be modified directly' USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_admin() THEN
      IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
        RAISE EXCEPTION 'Cannot transfer project ownership' USING ERRCODE = '42501';
      END IF;
      IF NEW.is_featured IS DISTINCT FROM OLD.is_featured THEN
        RAISE EXCEPTION 'Only administrators can feature projects' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_project_protected_fields ON public.projects;
CREATE TRIGGER trg_enforce_project_protected_fields
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.enforce_project_protected_fields();

-- 1c. project_contributors: invitees may only accept or decline a pending invite
CREATE OR REPLACE FUNCTION public.enforce_project_contributor_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.invited_email IS DISTINCT FROM OLD.invited_email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.contribution_description IS DISTINCT FROM OLD.contribution_description
       OR NEW.invited_by IS DISTINCT FROM OLD.invited_by
       OR NEW.invited_at IS DISTINCT FROM OLD.invited_at THEN
      RAISE EXCEPTION 'Invited contributors can only respond to their invitation status' USING ERRCODE = '42501';
    END IF;

    IF OLD.invitation_status <> 'pending' THEN
      RAISE EXCEPTION 'Invitation has already been responded to' USING ERRCODE = '42501';
    END IF;

    IF NEW.invitation_status NOT IN ('accepted', 'declined') THEN
      RAISE EXCEPTION 'Invalid invitation status transition' USING ERRCODE = '22023';
    END IF;

    NEW.accepted_at := CASE WHEN NEW.invitation_status = 'accepted' THEN NOW() ELSE NULL END;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_project_contributor_update ON public.project_contributors;
CREATE TRIGGER trg_enforce_project_contributor_update
  BEFORE UPDATE ON public.project_contributors
  FOR EACH ROW EXECUTE FUNCTION public.enforce_project_contributor_update();

-- 1d. reviews: lock identity & scope fields on update
CREATE OR REPLACE FUNCTION public.enforce_review_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.reviewer_id IS DISTINCT FROM OLD.reviewer_id
       OR NEW.review_type IS DISTINCT FROM OLD.review_type
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Cannot change review project, reviewer, or type' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_review_immutable_fields ON public.reviews;
CREATE TRIGGER trg_enforce_review_immutable_fields
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.enforce_review_immutable_fields();

-- 1e. comments: lock identity, project & parent thread on update; enforce length
CREATE OR REPLACE FUNCTION public.enforce_comment_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF char_length(TRIM(NEW.content)) < 2 OR char_length(NEW.content) > 2000 THEN
    RAISE EXCEPTION 'Comment must be between 2 and 2000 characters' USING ERRCODE = '22023';
  END IF;

  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.parent_id IS DISTINCT FROM OLD.parent_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Cannot change comment project, author, or parent thread' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_comment_immutable_fields ON public.comments;
CREATE TRIGGER trg_enforce_comment_immutable_fields
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_comment_immutable_fields();

-- 1f. notifications: recipients may only toggle is_read
CREATE OR REPLACE FUNCTION public.enforce_notification_read_only_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.recipient_id IS DISTINCT FROM OLD.recipient_id
       OR NEW.actor_id IS DISTINCT FROM OLD.actor_id
       OR NEW.notification_type IS DISTINCT FROM OLD.notification_type
       OR NEW.entity_type IS DISTINCT FROM OLD.entity_type
       OR NEW.entity_id IS DISTINCT FROM OLD.entity_id
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.action_url IS DISTINCT FROM OLD.action_url
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Only notification read status can be updated' USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_notification_read_only_update ON public.notifications;
CREATE TRIGGER trg_enforce_notification_read_only_update
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.enforce_notification_read_only_update();

-- ============================================================
-- 2. Harden RLS Policies (explicit, zero FOR ALL write overlaps)
-- ============================================================

-- 2a. technologies: restrict non-admin inserts to validated custom 'Other' tags
DROP POLICY IF EXISTS "Authenticated users can add technologies" ON public.technologies;
CREATE POLICY "Authenticated users can add technologies"
  ON public.technologies FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND category = 'Other'
      AND char_length(TRIM(name)) BETWEEN 1 AND 40
      AND char_length(slug) BETWEEN 1 AND 50
      AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    )
  );

-- 2b. profiles: block suspended users from self-editing or deleting evidence
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (
    (id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  )
  WITH CHECK (
    (
      id = auth.uid()
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND role = public.get_my_role()
      AND is_suspended = public.get_my_suspended()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE TO authenticated
  USING (
    (id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

-- 2c. projects: zero counters on insert; block suspended owners on update/delete
DROP POLICY IF EXISTS "Owners create own projects" ON public.projects;
CREATE POLICY "Owners create own projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND is_featured = FALSE
    AND likes_count = 0
    AND bookmarks_count = 0
    AND views_count = 0
    AND comments_count = 0
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Owners or admins update projects" ON public.projects;
CREATE POLICY "Owners or admins update projects"
  ON public.projects FOR UPDATE TO authenticated
  USING (
    (owner_id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  )
  WITH CHECK (
    (
      owner_id = auth.uid()
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND is_featured = public.get_project_featured(projects.id)
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Owners or admins delete projects" ON public.projects;
CREATE POLICY "Owners or admins delete projects"
  ON public.projects FOR DELETE TO authenticated
  USING (
    (owner_id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

-- 2d. project_technologies (split FOR ALL into explicit write policies)
DROP POLICY IF EXISTS "Project owner manages technologies" ON public.project_technologies;
DROP POLICY IF EXISTS "Project owner inserts technologies" ON public.project_technologies;
CREATE POLICY "Project owner inserts technologies"
  ON public.project_technologies FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Project owner updates technologies" ON public.project_technologies;
CREATE POLICY "Project owner updates technologies"
  ON public.project_technologies FOR UPDATE TO authenticated
  USING (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  )
  WITH CHECK (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Project owner deletes technologies" ON public.project_technologies;
CREATE POLICY "Project owner deletes technologies"
  ON public.project_technologies FOR DELETE TO authenticated
  USING (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

-- 2e. project_media (split FOR ALL into explicit write policies)
DROP POLICY IF EXISTS "Project owner manages media" ON public.project_media;
DROP POLICY IF EXISTS "Project owner inserts media" ON public.project_media;
CREATE POLICY "Project owner inserts media"
  ON public.project_media FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Project owner updates media" ON public.project_media;
CREATE POLICY "Project owner updates media"
  ON public.project_media FOR UPDATE TO authenticated
  USING (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  )
  WITH CHECK (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Project owner deletes media" ON public.project_media;
CREATE POLICY "Project owner deletes media"
  ON public.project_media FOR DELETE TO authenticated
  USING (
    (public.is_project_owner(project_id) AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

-- 2f. project_contributors
DROP POLICY IF EXISTS "Project owner invites contributors" ON public.project_contributors;
CREATE POLICY "Project owner invites contributors"
  ON public.project_contributors FOR INSERT TO authenticated
  WITH CHECK (
    invitation_status = 'pending'
    AND accepted_at IS NULL
    AND invited_by = auth.uid()
    AND COALESCE(user_id, '00000000-0000-0000-0000-000000000000'::UUID) <> auth.uid()
    AND public.is_project_owner(project_id)
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Invited student responds to invitation" ON public.project_contributors;
CREATE POLICY "Invited student responds to invitation"
  ON public.project_contributors FOR UPDATE TO authenticated
  USING (
    (
      user_id = auth.uid()
      AND invitation_status = 'pending'
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    )
    OR public.is_admin()
  )
  WITH CHECK (
    (
      user_id = auth.uid()
      AND invitation_status IN ('accepted', 'declined')
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Owner or contributor removes association" ON public.project_contributors;
CREATE POLICY "Owner or contributor removes association"
  ON public.project_contributors FOR DELETE TO authenticated
  USING (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND (user_id = auth.uid() OR public.is_project_owner(project_id))
    )
  );

-- 2g. reviews & review_ratings (split FOR ALL into explicit write policies)
DROP POLICY IF EXISTS "Authenticated users create reviews" ON public.reviews;
CREATE POLICY "Authenticated users create reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND public.can_view_project(reviews.project_id)
    AND NOT public.is_project_owner(reviews.project_id)
    AND NOT public.is_accepted_contributor(reviews.project_id)
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = reviews.project_id
        AND p.is_draft = FALSE
        AND p.visibility IN ('public', 'unlisted')
    )
  );

DROP POLICY IF EXISTS "Reviewers update own reviews" ON public.reviews;
CREATE POLICY "Reviewers update own reviews"
  ON public.reviews FOR UPDATE TO authenticated
  USING (
    (reviewer_id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  )
  WITH CHECK (
    (
      reviewer_id = auth.uid()
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND public.can_view_project(reviews.project_id)
      AND NOT public.is_project_owner(reviews.project_id)
      AND NOT public.is_accepted_contributor(reviews.project_id)
      AND EXISTS (
        SELECT 1 FROM public.projects p
        WHERE p.id = reviews.project_id
          AND p.is_draft = FALSE
          AND p.visibility IN ('public', 'unlisted')
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Reviewers or admins delete reviews" ON public.reviews;
CREATE POLICY "Reviewers or admins delete reviews"
  ON public.reviews FOR DELETE TO authenticated
  USING (
    (reviewer_id = auth.uid() AND COALESCE(public.get_my_suspended(), FALSE) = FALSE)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Reviewers manage own review ratings" ON public.review_ratings;
DROP POLICY IF EXISTS "Reviewers insert own review ratings" ON public.review_ratings;
CREATE POLICY "Reviewers insert own review ratings"
  ON public.review_ratings FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND EXISTS (
        SELECT 1 FROM public.reviews r
        WHERE r.id = review_ratings.review_id
          AND r.reviewer_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Reviewers update own review ratings" ON public.review_ratings;
CREATE POLICY "Reviewers update own review ratings"
  ON public.review_ratings FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND EXISTS (
        SELECT 1 FROM public.reviews r
        WHERE r.id = review_ratings.review_id
          AND r.reviewer_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND EXISTS (
        SELECT 1 FROM public.reviews r
        WHERE r.id = review_ratings.review_id
          AND r.reviewer_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Reviewers delete own review ratings" ON public.review_ratings;
CREATE POLICY "Reviewers delete own review ratings"
  ON public.review_ratings FOR DELETE TO authenticated
  USING (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND EXISTS (
        SELECT 1 FROM public.reviews r
        WHERE r.id = review_ratings.review_id
          AND r.reviewer_id = auth.uid()
      )
    )
  );

-- 2h. comments
DROP POLICY IF EXISTS "Authenticated users comment" ON public.comments;
CREATE POLICY "Authenticated users comment"
  ON public.comments FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND char_length(TRIM(content)) BETWEEN 2 AND 2000
    AND char_length(content) <= 2000
    AND public.can_view_project(comments.project_id)
    AND (
      comments.parent_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.comments parent_c
        WHERE parent_c.id = comments.parent_id
          AND parent_c.project_id = comments.project_id
          AND parent_c.parent_id IS NULL
      )
    )
  );

DROP POLICY IF EXISTS "Users edit own comments" ON public.comments;
CREATE POLICY "Users edit own comments"
  ON public.comments FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  )
  WITH CHECK (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND char_length(TRIM(content)) BETWEEN 2 AND 2000
    AND char_length(content) <= 2000
    AND public.can_view_project(comments.project_id)
  );

DROP POLICY IF EXISTS "Users or admins delete comments" ON public.comments;
CREATE POLICY "Users or admins delete comments"
  ON public.comments FOR DELETE TO authenticated
  USING (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND (user_id = auth.uid() OR public.is_project_owner(project_id))
    )
  );

-- 2i. project_likes, bookmarks, follows, reports
DROP POLICY IF EXISTS "Users manage own likes" ON public.project_likes;
DROP POLICY IF EXISTS "Users insert own likes" ON public.project_likes;
CREATE POLICY "Users insert own likes"
  ON public.project_likes FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND public.can_view_project(project_id)
  );

DROP POLICY IF EXISTS "Users delete own likes" ON public.project_likes;
CREATE POLICY "Users delete own likes"
  ON public.project_likes FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users manage own bookmarks" ON public.bookmarks;
CREATE POLICY "Users manage own bookmarks"
  ON public.bookmarks FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND public.can_view_project(project_id)
  );

DROP POLICY IF EXISTS "Users delete own bookmarks" ON public.bookmarks;
CREATE POLICY "Users delete own bookmarks"
  ON public.bookmarks FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users manage own follows" ON public.follows;
CREATE POLICY "Users manage own follows"
  ON public.follows FOR INSERT TO authenticated
  WITH CHECK (
    follower_id = auth.uid()
    AND follower_id <> following_id
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = follows.following_id
        AND p.visibility = 'public'
        AND p.is_suspended = FALSE
    )
  );

DROP POLICY IF EXISTS "Users unfollow" ON public.follows;
CREATE POLICY "Users unfollow"
  ON public.follows FOR DELETE TO authenticated
  USING (
    follower_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Reporters submit reports" ON public.reports;
CREATE POLICY "Reporters submit reports"
  ON public.reports FOR INSERT TO authenticated
  WITH CHECK (
    reporter_id = auth.uid()
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    AND status = 'pending'
    AND moderator_id IS NULL
    AND resolution_note IS NULL
    AND resolved_at IS NULL
  );

-- 2j. notifications: event-verified inserts (handles draft/private contributor declines via pc.invited_by)
DROP POLICY IF EXISTS "Authenticated users create notifications" ON public.notifications;
CREATE POLICY "Authenticated users create notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      actor_id = auth.uid()
      AND recipient_id <> auth.uid()
      AND is_read = FALSE
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND (notifications.message IS NULL OR char_length(notifications.message) <= 300)
      AND (
        notifications.action_url IS NULL
        OR notifications.action_url = '/'
        OR notifications.action_url ~ '^/[^/\\]'
      )
      AND (
        (
          notifications.notification_type = 'contributor_invite_received'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1 FROM public.project_contributors pc
            WHERE pc.project_id = notifications.entity_id
              AND pc.user_id = notifications.recipient_id
              AND pc.invited_by = auth.uid()
              AND pc.invitation_status = 'pending'
          )
        )
        OR (
          notifications.notification_type = 'contributor_invite_accepted'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1 FROM public.project_contributors pc
            WHERE pc.project_id = notifications.entity_id
              AND pc.user_id = auth.uid()
              AND pc.invitation_status = 'accepted'
              AND (
                pc.invited_by = notifications.recipient_id
                OR EXISTS (
                  SELECT 1 FROM public.projects p
                  WHERE p.id = pc.project_id AND p.owner_id = notifications.recipient_id
                )
              )
          )
        )
        OR (
          notifications.notification_type = 'contributor_invite_declined'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1 FROM public.project_contributors pc
            WHERE pc.project_id = notifications.entity_id
              AND pc.user_id = auth.uid()
              AND pc.invitation_status = 'declined'
              AND (
                pc.invited_by = notifications.recipient_id
                OR EXISTS (
                  SELECT 1 FROM public.projects p
                  WHERE p.id = pc.project_id AND p.owner_id = notifications.recipient_id
                )
              )
          )
        )
        OR (
          notifications.notification_type = 'new_review'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1
            FROM public.reviews r
            JOIN public.projects p ON p.id = r.project_id
            WHERE r.project_id = notifications.entity_id
              AND r.reviewer_id = auth.uid()
              AND p.owner_id = notifications.recipient_id
          )
        )
        OR (
          notifications.notification_type = 'new_comment'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1
            FROM public.comments c
            JOIN public.projects p ON p.id = c.project_id
            WHERE c.project_id = notifications.entity_id
              AND c.user_id = auth.uid()
              AND c.parent_id IS NULL
              AND p.owner_id = notifications.recipient_id
          )
        )
        OR (
          notifications.notification_type = 'new_reply'
          AND notifications.entity_type = 'project'
          AND EXISTS (
            SELECT 1
            FROM public.comments reply_c
            JOIN public.comments parent_c ON parent_c.id = reply_c.parent_id
            WHERE reply_c.project_id = notifications.entity_id
              AND reply_c.user_id = auth.uid()
              AND parent_c.user_id = notifications.recipient_id
          )
        )
        OR (
          notifications.notification_type = 'new_follower'
          AND notifications.entity_type = 'profile'
          AND notifications.entity_id = auth.uid()
          AND EXISTS (
            SELECT 1 FROM public.follows f
            WHERE f.follower_id = auth.uid()
              AND f.following_id = notifications.recipient_id
          )
        )
      )
    )
  );

-- ============================================================
-- 3. Atomic View Counter Deduplication (race-condition safe)
-- ============================================================
ALTER TABLE public.project_views
  ADD COLUMN IF NOT EXISTS view_bucket BIGINT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_project_views_dedup_bucket
  ON public.project_views (project_id, visitor_identifier, view_bucket)
  WHERE visitor_identifier IS NOT NULL AND view_bucket IS NOT NULL;

CREATE OR REPLACE FUNCTION public.increment_project_view(
  p_project_id UUID,
  p_visitor_identifier TEXT DEFAULT NULL,
  p_referrer TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner_id UUID;
  v_visitor TEXT;
  v_bucket BIGINT;
BEGIN
  IF p_project_id IS NULL THEN
    RETURN;
  END IF;

  SELECT p.owner_id INTO v_owner_id
  FROM public.projects p
  WHERE p.id = p_project_id
    AND p.is_draft = FALSE
    AND p.visibility IN ('public', 'unlisted');

  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- Defense-in-depth if ever called with a user JWT context
  IF auth.uid() IS NOT NULL AND v_owner_id = auth.uid() THEN
    RETURN;
  END IF;

  IF auth.uid() IS NOT NULL THEN
    v_visitor := 'u:' || auth.uid()::TEXT;
  ELSIF NULLIF(TRIM(p_visitor_identifier), '') IS NOT NULL THEN
    -- Hash caller-provided identifier using PostgreSQL 14+ built-in sha256() (pg_catalog)
    v_visitor := 'ext:' || LEFT(encode(sha256(convert_to(LEFT(TRIM(p_visitor_identifier), 256), 'UTF8')), 'hex'), 32);
  ELSE
    -- Fail closed: do not record or increment un-identifiable views.
    RETURN;
  END IF;

  v_bucket := FLOOR(EXTRACT(EPOCH FROM NOW()) / 1800)::BIGINT; -- 30-min bucket

  INSERT INTO public.project_views (project_id, visitor_identifier, referrer, view_bucket)
  VALUES (p_project_id, v_visitor, LEFT(NULLIF(TRIM(p_referrer), ''), 300), v_bucket)
  ON CONFLICT (project_id, visitor_identifier, view_bucket)
    WHERE visitor_identifier IS NOT NULL AND view_bucket IS NOT NULL
  DO NOTHING;

  IF FOUND THEN
    UPDATE public.projects
    SET views_count = views_count + 1
    WHERE id = p_project_id;
  END IF;
END;
$$;

-- Restrict RPC strictly to server-side service_role callers so anon/authenticated
-- cannot call it directly with missing or fabricated identifiers.
REVOKE EXECUTE ON FUNCTION public.increment_project_view(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_project_view(UUID, TEXT, TEXT) TO service_role;

-- ============================================================
-- 4. Storage Policies (block suspended + add WITH CHECK on UPDATE)
--    Bucket public flag intentionally unchanged until Phase 4 signed-URL migration.
-- ============================================================
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users upload own project media" ON storage.objects;
CREATE POLICY "Users upload own project media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users update own project media" ON storage.objects;
CREATE POLICY "Users update own project media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  )
  WITH CHECK (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users delete own project media" ON storage.objects;
CREATE POLICY "Users delete own project media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users upload own project videos" ON storage.objects;
CREATE POLICY "Users upload own project videos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users update own project videos" ON storage.objects;
CREATE POLICY "Users update own project videos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  )
  WITH CHECK (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Users delete own project videos" ON storage.objects;
CREATE POLICY "Users delete own project videos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

-- ============================================================
-- 5. Revoke direct RPC execution on internal trigger functions
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_likes_count() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_bookmarks_count() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_comments_count() FROM PUBLIC, anon, authenticated;

COMMIT;
