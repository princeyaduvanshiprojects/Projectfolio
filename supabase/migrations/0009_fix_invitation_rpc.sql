-- Fix ambiguous column reference "owner_id" inside respond_to_invitation_by_token
-- Caused by RETURNS TABLE output column `owner_id` colliding with unqualified `SELECT ... owner_id FROM public.projects`.
-- Safe and idempotent to run on live databases.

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

REVOKE ALL ON FUNCTION public.respond_to_invitation_by_token(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.respond_to_invitation_by_token(TEXT, TEXT) TO authenticated;
