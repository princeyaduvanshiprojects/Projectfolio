-- ProjectFolio Row Level Security Policies
-- Enforces PRD Section 13: Security and Privacy Requirements
-- Recursion-safe helpers use SECURITY DEFINER with fixed search_path = public

-- Helper: Check whether the current authenticated user is an active administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = FALSE
  );
$$;

-- Helper: Check whether current user owns a project (bypasses RLS to avoid mutual recursion)
CREATE OR REPLACE FUNCTION public.is_project_owner(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = p_project_id AND p.owner_id = auth.uid()
  );
$$;

-- Helper: Check whether current user is an accepted contributor (bypasses RLS to avoid mutual recursion)
CREATE OR REPLACE FUNCTION public.is_accepted_contributor(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.project_contributors pc
    WHERE pc.project_id = p_project_id
      AND pc.user_id = auth.uid()
      AND pc.invitation_status = 'accepted'
  );
$$;

-- Helper: Check whether a project is readable by the current user
CREATE OR REPLACE FUNCTION public.can_view_project(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = p_project_id
      AND (
        (p.is_draft = FALSE AND p.visibility IN ('public', 'unlisted'))
        OR p.owner_id = auth.uid()
        OR public.is_admin()
        OR public.is_accepted_contributor(p.id)
      )
  );
$$;

-- Helper: Read own role/suspension safely for WITH CHECK policies
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_my_suspended()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_suspended FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_project_featured(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_featured FROM public.projects WHERE id = p_project_id;
$$;

-- Enable RLS on all tables
ALTER TABLE public.education_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_technologies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_contributors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_views ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- education_programs, categories, technologies
-- ============================================================
DROP POLICY IF EXISTS "Public read active education programs" ON public.education_programs;
CREATE POLICY "Public read active education programs"
  ON public.education_programs FOR SELECT USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage education programs" ON public.education_programs;
CREATE POLICY "Admins manage education programs"
  ON public.education_programs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read technologies" ON public.technologies;
CREATE POLICY "Public read technologies"
  ON public.technologies FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Authenticated users can add technologies" ON public.technologies;
CREATE POLICY "Authenticated users can add technologies"
  ON public.technologies FOR INSERT TO authenticated WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Admins update or delete technologies" ON public.technologies;
CREATE POLICY "Admins update or delete technologies"
  ON public.technologies FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins delete technologies" ON public.technologies;
CREATE POLICY "Admins delete technologies"
  ON public.technologies FOR DELETE USING (public.is_admin());

-- ============================================================
-- profiles (users can only edit own profile, cannot self-elevate role or unsuspend)
-- ============================================================
DROP POLICY IF EXISTS "Public profiles are viewable" ON public.profiles;
CREATE POLICY "Public profiles are viewable"
  ON public.profiles FOR SELECT
  USING (
    (visibility = 'public' AND is_suspended = FALSE)
    OR id = auth.uid()
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (
    (
      id = auth.uid()
      AND role = public.get_my_role()
      AND is_suspended = public.get_my_suspended()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
CREATE POLICY "Users can delete own profile"
  ON public.profiles FOR DELETE
  USING (id = auth.uid() OR public.is_admin());

-- ============================================================
-- projects (recursion-safe policies)
-- ============================================================
DROP POLICY IF EXISTS "Projects visibility read" ON public.projects;
CREATE POLICY "Projects visibility read"
  ON public.projects FOR SELECT
  USING (
    (is_draft = FALSE AND is_archived = FALSE AND visibility IN ('public', 'unlisted'))
    OR (is_draft = FALSE AND visibility = 'unlisted' AND is_archived = TRUE)
    OR owner_id = auth.uid()
    OR public.is_admin()
    OR public.is_accepted_contributor(projects.id)
  );

DROP POLICY IF EXISTS "Owners create own projects" ON public.projects;
CREATE POLICY "Owners create own projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid()
    AND is_featured = FALSE
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

DROP POLICY IF EXISTS "Owners or admins update projects" ON public.projects;
CREATE POLICY "Owners or admins update projects"
  ON public.projects FOR UPDATE
  USING (owner_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    (owner_id = auth.uid() AND is_featured = public.get_project_featured(projects.id))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Owners or admins delete projects" ON public.projects;
CREATE POLICY "Owners or admins delete projects"
  ON public.projects FOR DELETE
  USING (owner_id = auth.uid() OR public.is_admin());

-- ============================================================
-- project_technologies & project_media
-- ============================================================
DROP POLICY IF EXISTS "Project tech read" ON public.project_technologies;
CREATE POLICY "Project tech read"
  ON public.project_technologies FOR SELECT
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Project owner manages technologies" ON public.project_technologies;
CREATE POLICY "Project owner manages technologies"
  ON public.project_technologies FOR ALL
  USING (public.is_project_owner(project_id) OR public.is_admin())
  WITH CHECK (public.is_project_owner(project_id) OR public.is_admin());

DROP POLICY IF EXISTS "Project media read" ON public.project_media;
CREATE POLICY "Project media read"
  ON public.project_media FOR SELECT
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Project owner manages media" ON public.project_media;
CREATE POLICY "Project owner manages media"
  ON public.project_media FOR ALL
  USING (public.is_project_owner(project_id) OR public.is_admin())
  WITH CHECK (public.is_project_owner(project_id) OR public.is_admin());

-- ============================================================
-- project_contributors (pending invitations stay private; recursion-safe)
-- ============================================================
DROP POLICY IF EXISTS "Contributors read policy" ON public.project_contributors;
CREATE POLICY "Contributors read policy"
  ON public.project_contributors FOR SELECT
  USING (
    (invitation_status = 'accepted' AND public.can_view_project(project_id))
    OR user_id = auth.uid()
    OR public.is_project_owner(project_id)
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Project owner invites contributors" ON public.project_contributors;
CREATE POLICY "Project owner invites contributors"
  ON public.project_contributors FOR INSERT TO authenticated
  WITH CHECK (
    invitation_status = 'pending'
    AND invited_by = auth.uid()
    AND public.is_project_owner(project_id)
  );

DROP POLICY IF EXISTS "Invited student responds to invitation" ON public.project_contributors;
CREATE POLICY "Invited student responds to invitation"
  ON public.project_contributors FOR UPDATE
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    (user_id = auth.uid() AND invitation_status IN ('accepted', 'declined'))
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "Owner or contributor removes association" ON public.project_contributors;
CREATE POLICY "Owner or contributor removes association"
  ON public.project_contributors FOR DELETE
  USING (
    user_id = auth.uid()
    OR public.is_project_owner(project_id)
    OR public.is_admin()
  );

-- ============================================================
-- reviews & review_ratings (no self-reviews)
-- ============================================================
DROP POLICY IF EXISTS "Reviews read" ON public.reviews;
CREATE POLICY "Reviews read"
  ON public.reviews FOR SELECT
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Authenticated users create reviews" ON public.reviews;
CREATE POLICY "Authenticated users create reviews"
  ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (
    reviewer_id = auth.uid()
    AND public.can_view_project(project_id)
    AND NOT public.is_project_owner(project_id)
  );

DROP POLICY IF EXISTS "Reviewers update own reviews" ON public.reviews;
CREATE POLICY "Reviewers update own reviews"
  ON public.reviews FOR UPDATE
  USING (reviewer_id = auth.uid() OR public.is_admin())
  WITH CHECK (reviewer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Reviewers or admins delete reviews" ON public.reviews;
CREATE POLICY "Reviewers or admins delete reviews"
  ON public.reviews FOR DELETE
  USING (reviewer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Review ratings read" ON public.review_ratings;
CREATE POLICY "Review ratings read"
  ON public.review_ratings FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.reviews r WHERE r.id = review_id AND public.can_view_project(r.project_id))
  );

DROP POLICY IF EXISTS "Reviewers manage own review ratings" ON public.review_ratings;
CREATE POLICY "Reviewers manage own review ratings"
  ON public.review_ratings FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.reviews r WHERE r.id = review_id AND (r.reviewer_id = auth.uid() OR public.is_admin()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.reviews r WHERE r.id = review_id AND (r.reviewer_id = auth.uid() OR public.is_admin()))
  );

-- ============================================================
-- comments
-- ============================================================
DROP POLICY IF EXISTS "Comments read" ON public.comments;
CREATE POLICY "Comments read"
  ON public.comments FOR SELECT
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Authenticated users comment" ON public.comments;
CREATE POLICY "Authenticated users comment"
  ON public.comments FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users edit own comments" ON public.comments;
CREATE POLICY "Users edit own comments"
  ON public.comments FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users or admins delete comments" ON public.comments;
CREATE POLICY "Users or admins delete comments"
  ON public.comments FOR DELETE
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR public.is_project_owner(project_id)
  );

-- ============================================================
-- project_likes, bookmarks (strictly private!), follows
-- ============================================================
DROP POLICY IF EXISTS "Likes read" ON public.project_likes;
CREATE POLICY "Likes read"
  ON public.project_likes FOR SELECT
  USING (public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users manage own likes" ON public.project_likes;
CREATE POLICY "Users manage own likes"
  ON public.project_likes FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND public.can_view_project(project_id));

DROP POLICY IF EXISTS "Bookmarks are strictly private" ON public.bookmarks;
CREATE POLICY "Bookmarks are strictly private"
  ON public.bookmarks FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own bookmarks" ON public.bookmarks;
CREATE POLICY "Users manage own bookmarks"
  ON public.bookmarks FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.can_view_project(project_id));

DROP POLICY IF EXISTS "Users delete own bookmarks" ON public.bookmarks;
CREATE POLICY "Users delete own bookmarks"
  ON public.bookmarks FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Follows public read" ON public.follows;
CREATE POLICY "Follows public read"
  ON public.follows FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Users manage own follows" ON public.follows;
CREATE POLICY "Users manage own follows"
  ON public.follows FOR INSERT TO authenticated
  WITH CHECK (follower_id = auth.uid() AND follower_id <> following_id);

DROP POLICY IF EXISTS "Users unfollow" ON public.follows;
CREATE POLICY "Users unfollow"
  ON public.follows FOR DELETE TO authenticated
  USING (follower_id = auth.uid());

-- ============================================================
-- notifications (recipient only)
-- ============================================================
DROP POLICY IF EXISTS "Recipients read own notifications" ON public.notifications;
CREATE POLICY "Recipients read own notifications"
  ON public.notifications FOR SELECT TO authenticated
  USING (recipient_id = auth.uid());

DROP POLICY IF EXISTS "Authenticated users create notifications" ON public.notifications;
CREATE POLICY "Authenticated users create notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Recipients mark notifications read" ON public.notifications;
CREATE POLICY "Recipients mark notifications read"
  ON public.notifications FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

DROP POLICY IF EXISTS "Recipients delete own notifications" ON public.notifications;
CREATE POLICY "Recipients delete own notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (recipient_id = auth.uid());

-- ============================================================
-- reports & audit_logs
-- ============================================================
DROP POLICY IF EXISTS "Reporters submit reports" ON public.reports;
CREATE POLICY "Reporters submit reports"
  ON public.reports FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid());

DROP POLICY IF EXISTS "Reporters or admins view reports" ON public.reports;
CREATE POLICY "Reporters or admins view reports"
  ON public.reports FOR SELECT TO authenticated
  USING (reporter_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage reports" ON public.reports;
CREATE POLICY "Admins manage reports"
  ON public.reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins view audit logs" ON public.audit_logs;
CREATE POLICY "Admins view audit logs"
  ON public.audit_logs FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "Admins write audit logs" ON public.audit_logs;
CREATE POLICY "Admins write audit logs"
  ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND admin_id = auth.uid());

-- ============================================================
-- project_views (owner & admin aggregate read; insert via RPC)
-- ============================================================
DROP POLICY IF EXISTS "Owners and admins view project analytics" ON public.project_views;
CREATE POLICY "Owners and admins view project analytics"
  ON public.project_views FOR SELECT TO authenticated
  USING (public.is_project_owner(project_id) OR public.is_admin());
