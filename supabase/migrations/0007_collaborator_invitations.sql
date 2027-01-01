-- Collaborator invitation tokens, expiration, email-matching RLS, and secure RPCs
-- Extends existing public.project_contributors (no duplicate tables).

ALTER TABLE public.project_contributors
  ADD COLUMN IF NOT EXISTS invitation_token TEXT,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days'),
  ADD COLUMN IF NOT EXISTS email_delivery_status TEXT CHECK (
    email_delivery_status IS NULL
    OR email_delivery_status IN ('sent', 'failed', 'not_configured', 'skipped')
  ),
  ADD COLUMN IF NOT EXISTS email_sent_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS idx_project_contributors_token
  ON public.project_contributors(invitation_token)
  WHERE invitation_token IS NOT NULL;

-- Prevent duplicate active (pending or accepted) email invitations on the same project
DROP INDEX IF EXISTS idx_unique_pending_email_invite;
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_active_email_invite
  ON public.project_contributors(project_id, LOWER(invited_email))
  WHERE invited_email IS NOT NULL AND invitation_status IN ('pending', 'accepted');

-- Helper: normalized authenticated user email from JWT
CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS TEXT
LANGUAGE SQL
STABLE
AS $$
  SELECT NULLIF(LOWER(TRIM(COALESCE(auth.jwt() ->> 'email', ''))), '');
$$;

-- Mask an email address safely for unauthenticated/mismatch previews (e.g., a***@gmail.com)
CREATE OR REPLACE FUNCTION public.mask_email_hint(p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_local TEXT;
  v_domain TEXT;
  v_at INT;
BEGIN
  IF p_email IS NULL OR position('@' IN p_email) = 0 THEN
    RETURN NULL;
  END IF;
  v_at := position('@' IN p_email);
  v_local := substring(p_email FROM 1 FOR v_at - 1);
  v_domain := substring(p_email FROM v_at + 1);
  IF char_length(v_local) <= 1 THEN
    RETURN '*@' || v_domain;
  END IF;
  RETURN left(v_local, 1) || '***@' || v_domain;
END;
$$;

-- Update SELECT policy so email-invited users can see their own pending invitations
DROP POLICY IF EXISTS "Contributors read policy" ON public.project_contributors;
CREATE POLICY "Contributors read policy"
  ON public.project_contributors FOR SELECT
  USING (
    (invitation_status = 'accepted' AND public.can_view_project(project_id))
    OR user_id = auth.uid()
    OR (
      invited_email IS NOT NULL
      AND public.current_user_email() IS NOT NULL
      AND LOWER(invited_email) = public.current_user_email()
    )
    OR public.is_project_owner(project_id)
    OR public.is_admin()
  );

-- Update INSERT policy to forbid inviting your own email and enforce valid initial state
DROP POLICY IF EXISTS "Project owner invites contributors" ON public.project_contributors;
CREATE POLICY "Project owner invites contributors"
  ON public.project_contributors FOR INSERT TO authenticated
  WITH CHECK (
    invitation_status = 'pending'
    AND accepted_at IS NULL
    AND invited_by = auth.uid()
    AND COALESCE(user_id, '00000000-0000-0000-0000-000000000000'::UUID) <> auth.uid()
    AND (
      invited_email IS NULL
      OR public.current_user_email() IS NULL
      OR LOWER(invited_email) <> public.current_user_email()
    )
    AND (expires_at IS NULL OR expires_at > NOW())
    AND public.is_project_owner(project_id)
    AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
  );

-- Update UPDATE policy so invitees matched by user_id OR email can claim & respond before expiry
DROP POLICY IF EXISTS "Invited student responds to invitation" ON public.project_contributors;
DROP POLICY IF EXISTS "Invited user responds to invitation" ON public.project_contributors;
CREATE POLICY "Invited user responds to invitation"
  ON public.project_contributors FOR UPDATE TO authenticated
  USING (
    (
      invitation_status = 'pending'
      AND (expires_at IS NULL OR expires_at > NOW())
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND (
        user_id = auth.uid()
        OR (
          user_id IS NULL
          AND invited_email IS NOT NULL
          AND public.current_user_email() IS NOT NULL
          AND LOWER(invited_email) = public.current_user_email()
        )
      )
    )
    OR (
      invitation_status = 'pending'
      AND public.is_project_owner(project_id)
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
    OR (
      invitation_status = 'pending'
      AND public.is_project_owner(project_id)
      AND COALESCE(public.get_my_suspended(), FALSE) = FALSE
    )
    OR public.is_admin()
  );

-- Update DELETE policy so email-matched invitees or project owners can remove/revoke invitations
DROP POLICY IF EXISTS "Owner or contributor removes association" ON public.project_contributors;
CREATE POLICY "Owner or contributor removes association"
  ON public.project_contributors FOR DELETE TO authenticated
  USING (
    public.is_admin()
    OR (
      COALESCE(public.get_my_suspended(), FALSE) = FALSE
      AND (
        user_id = auth.uid()
        OR (
          user_id IS NULL
          AND invited_email IS NOT NULL
          AND public.current_user_email() IS NOT NULL
          AND LOWER(invited_email) = public.current_user_email()
        )
        OR public.is_project_owner(project_id)
      )
    )
  );

-- Harden update trigger:
-- 1) Invitees can claim NULL user_id -> auth.uid() only when invited_email matches their JWT email.
-- 2) Invitees cannot accept/decline expired or already-responded invitations.
-- 3) Project owners can only refresh email delivery status / timestamps while pending.
CREATE OR REPLACE FUNCTION public.enforce_project_contributor_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_is_owner BOOLEAN;
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    v_email := public.current_user_email();
    v_is_owner := public.is_project_owner(OLD.project_id);

    -- Path A: Project owner refreshing pending email delivery metadata
    IF v_is_owner
       AND OLD.invitation_status = 'pending'
       AND NEW.invitation_status = 'pending'
       AND (OLD.user_id IS NULL OR OLD.user_id <> auth.uid()) THEN
      IF NEW.id IS DISTINCT FROM OLD.id
         OR NEW.project_id IS DISTINCT FROM OLD.project_id
         OR NEW.user_id IS DISTINCT FROM OLD.user_id
         OR NEW.invited_email IS DISTINCT FROM OLD.invited_email
         OR NEW.role IS DISTINCT FROM OLD.role
         OR NEW.contribution_description IS DISTINCT FROM OLD.contribution_description
         OR NEW.invited_by IS DISTINCT FROM OLD.invited_by
         OR NEW.invited_at IS DISTINCT FROM OLD.invited_at
         OR NEW.accepted_at IS DISTINCT FROM OLD.accepted_at
         OR NEW.invitation_token IS DISTINCT FROM OLD.invitation_token THEN
        RAISE EXCEPTION 'Project owners can only update delivery metadata on pending invitations' USING ERRCODE = '42501';
      END IF;
      RETURN NEW;
    END IF;

    -- Path B: Invited collaborator accepting or declining
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.project_id IS DISTINCT FROM OLD.project_id
       OR NEW.invited_email IS DISTINCT FROM OLD.invited_email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.contribution_description IS DISTINCT FROM OLD.contribution_description
       OR NEW.invited_by IS DISTINCT FROM OLD.invited_by
       OR NEW.invited_at IS DISTINCT FROM OLD.invited_at
       OR NEW.invitation_token IS DISTINCT FROM OLD.invitation_token
       OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
       OR NEW.email_delivery_status IS DISTINCT FROM OLD.email_delivery_status
       OR NEW.email_sent_at IS DISTINCT FROM OLD.email_sent_at THEN
      RAISE EXCEPTION 'Invited contributors can only respond to their invitation status' USING ERRCODE = '42501';
    END IF;

    -- Verify user_id immutability except claiming an email-targeted invitation
    IF OLD.user_id IS NOT NULL THEN
      IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Cannot reassign an invitation to another user' USING ERRCODE = '42501';
      END IF;
    ELSE
      IF NEW.user_id IS DISTINCT FROM auth.uid()
         OR OLD.invited_email IS NULL
         OR v_email IS NULL
         OR LOWER(OLD.invited_email) <> v_email THEN
        RAISE EXCEPTION 'Only the invited email recipient can claim this invitation' USING ERRCODE = '42501';
      END IF;
    END IF;

    IF OLD.invitation_status <> 'pending' THEN
      RAISE EXCEPTION 'Invitation has already been responded to' USING ERRCODE = '42501';
    END IF;

    IF OLD.expires_at IS NOT NULL AND OLD.expires_at <= NOW() THEN
      RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '42501';
    END IF;

    IF NEW.invitation_status NOT IN ('accepted', 'declined') THEN
      RAISE EXCEPTION 'Invalid invitation status transition' USING ERRCODE = '22023';
    END IF;

    NEW.accepted_at := CASE WHEN NEW.invitation_status = 'accepted' THEN NOW() ELSE NULL END;
  END IF;

  RETURN NEW;
END;
$$;

-- Owner-scoped RPC: match an existing registered account by email for project invitations
CREATE OR REPLACE FUNCTION public.lookup_invitee_by_project_and_email(
  p_project_id UUID,
  p_email TEXT
)
RETURNS TABLE (user_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_project_owner(p_project_id) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF COALESCE(public.get_my_suspended(), FALSE) THEN
    RAISE EXCEPTION 'Account suspended' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT p.id
  FROM auth.users u
  JOIN public.profiles p ON p.id = u.id
  WHERE LOWER(u.email) = LOWER(TRIM(p_email))
  LIMIT 1;
END;
$$;

-- Owner-scoped RPC: get email of a user who already has a pending invitation on this project
CREATE OR REPLACE FUNCTION public.lookup_invitee_email_for_project(
  p_project_id UUID,
  p_user_id UUID
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_project_owner(p_project_id) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.project_contributors pc
    WHERE pc.project_id = p_project_id
      AND pc.user_id = p_user_id
      AND pc.invitation_status = 'pending'
  ) THEN
    RETURN NULL;
  END IF;

  SELECT u.email INTO v_email
  FROM auth.users u
  WHERE u.id = p_user_id
  LIMIT 1;

  RETURN v_email;
END;
$$;

-- Safe token preview RPC (does NOT leak raw emails or private project details)
CREATE OR REPLACE FUNCTION public.get_invitation_preview_by_token(p_token TEXT)
RETURNS TABLE (
  id UUID,
  project_id UUID,
  role TEXT,
  contribution_description TEXT,
  invitation_status TEXT,
  invited_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  is_expired BOOLEAN,
  masked_email TEXT,
  project_title TEXT,
  project_slug TEXT,
  project_tagline TEXT,
  inviter_name TEXT,
  inviter_username TEXT,
  is_recipient BOOLEAN,
  is_wrong_account BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_email TEXT;
BEGIN
  IF p_token IS NULL OR char_length(TRIM(p_token)) < 32 THEN
    RETURN;
  END IF;

  v_uid := auth.uid();
  v_email := public.current_user_email();

  RETURN QUERY
  SELECT
    pc.id,
    pc.project_id,
    pc.role,
    pc.contribution_description,
    pc.invitation_status,
    pc.invited_at,
    pc.expires_at,
    (pc.expires_at IS NOT NULL AND pc.expires_at <= NOW()) AS is_expired,
    public.mask_email_hint(pc.invited_email) AS masked_email,
    p.title AS project_title,
    p.slug AS project_slug,
    p.tagline AS project_tagline,
    inv.full_name AS inviter_name,
    inv.username AS inviter_username,
    CASE
      WHEN v_uid IS NULL THEN FALSE
      WHEN pc.user_id IS NOT NULL THEN pc.user_id = v_uid
      WHEN pc.invited_email IS NOT NULL AND v_email IS NOT NULL THEN LOWER(pc.invited_email) = v_email
      ELSE FALSE
    END AS is_recipient,
    CASE
      WHEN v_uid IS NULL THEN FALSE
      WHEN pc.user_id IS NOT NULL THEN pc.user_id <> v_uid
      WHEN pc.invited_email IS NOT NULL THEN (v_email IS NULL OR LOWER(pc.invited_email) <> v_email)
      ELSE TRUE
    END AS is_wrong_account
  FROM public.project_contributors pc
  JOIN public.projects p ON p.id = pc.project_id
  LEFT JOIN public.profiles inv ON inv.id = pc.invited_by
  WHERE pc.invitation_token = TRIM(p_token)
  LIMIT 1;
END;
$$;

-- Atomic token response RPC (verifies auth, recipient identity, expiry, and prevents duplicate acceptance)
CREATE OR REPLACE FUNCTION public.respond_to_invitation_by_token(
  p_token TEXT,
  p_decision TEXT
)
RETURNS TABLE (
  outcome TEXT,
  invitation_id UUID,
  project_id UUID,
  project_slug TEXT,
  project_title TEXT,
  owner_id UUID,
  role TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID;
  v_email TEXT;
  v_row public.project_contributors%ROWTYPE;
  v_proj RECORD;
BEGIN
  v_uid := auth.uid();
  v_email := public.current_user_email();

  IF v_uid IS NULL THEN
    RETURN QUERY SELECT 'unauthorized'::TEXT, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  IF COALESCE(public.get_my_suspended(), FALSE) THEN
    RETURN QUERY SELECT 'suspended'::TEXT, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  IF p_decision NOT IN ('accepted', 'declined') THEN
    RETURN QUERY SELECT 'invalid_decision'::TEXT, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  SELECT pc.* INTO v_row
  FROM public.project_contributors pc
  WHERE pc.invitation_token = TRIM(p_token)
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 'not_found'::TEXT, NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::UUID, NULL::TEXT;
    RETURN;
  END IF;

  SELECT p.id, p.slug, p.title, p.owner_id INTO v_proj
  FROM public.projects p
  WHERE p.id = v_row.project_id;

  -- Check recipient identity BEFORE modifying anything
  IF v_row.user_id IS NOT NULL THEN
    IF v_row.user_id <> v_uid THEN
      RETURN QUERY SELECT 'wrong_account'::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
      RETURN;
    END IF;
  ELSIF v_row.invited_email IS NOT NULL THEN
    IF v_email IS NULL OR LOWER(v_row.invited_email) <> v_email THEN
      RETURN QUERY SELECT 'wrong_account'::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
      RETURN;
    END IF;
  ELSE
    RETURN QUERY SELECT 'wrong_account'::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
    RETURN;
  END IF;

  IF v_row.invitation_status <> 'pending' THEN
    RETURN QUERY SELECT ('already_' || v_row.invitation_status)::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
    RETURN;
  END IF;

  IF v_row.expires_at IS NOT NULL AND v_row.expires_at <= NOW() THEN
    RETURN QUERY SELECT 'expired'::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
    RETURN;
  END IF;

  UPDATE public.project_contributors pc
  SET
    user_id = COALESCE(v_row.user_id, v_uid),
    invitation_status = p_decision,
    accepted_at = CASE WHEN p_decision = 'accepted' THEN NOW() ELSE NULL END
  WHERE pc.id = v_row.id;

  RETURN QUERY SELECT 'ok'::TEXT, v_row.id, v_row.project_id, v_proj.slug, v_proj.title, v_proj.owner_id, v_row.role;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_invitee_by_project_and_email(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_invitee_by_project_and_email(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.lookup_invitee_email_for_project(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_invitee_email_for_project(UUID, UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.get_invitation_preview_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_invitation_preview_by_token(TEXT) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.respond_to_invitation_by_token(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_to_invitation_by_token(TEXT, TEXT) TO authenticated;
