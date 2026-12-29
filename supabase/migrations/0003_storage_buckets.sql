-- ProjectFolio Storage Buckets & Policies
-- Supports profile avatars, project images (5 MB), and hardware project demo videos (50 MB)
-- Enforces file type restrictions and user-scoped folder ownership (<user_id>/<filename>)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'avatars',
    'avatars',
    TRUE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'project-media',
    'project-media',
    TRUE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'project-videos',
    'project-videos',
    TRUE,
    52428800,
    ARRAY['video/mp4', 'video/webm', 'video/quicktime']
  )
ON CONFLICT (id) DO UPDATE SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read for avatars, project images, and hardware demo videos
DROP POLICY IF EXISTS "Public read avatars" ON storage.objects;
CREATE POLICY "Public read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Public read project media" ON storage.objects;
CREATE POLICY "Public read project media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'project-media');

DROP POLICY IF EXISTS "Public read project videos" ON storage.objects;
CREATE POLICY "Public read project videos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'project-videos');

-- Authenticated upload/update/delete strictly scoped to user's own folder: <user_id>/<filename>
DROP POLICY IF EXISTS "Users upload own avatar" ON storage.objects;
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users update own avatar" ON storage.objects;
CREATE POLICY "Users update own avatar"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users delete own avatar" ON storage.objects;
CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users upload own project media" ON storage.objects;
CREATE POLICY "Users upload own project media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users update own project media" ON storage.objects;
CREATE POLICY "Users update own project media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users delete own project media" ON storage.objects;
CREATE POLICY "Users delete own project media"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-media'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users upload own project videos" ON storage.objects;
CREATE POLICY "Users upload own project videos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users update own project videos" ON storage.objects;
CREATE POLICY "Users update own project videos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "Users delete own project videos" ON storage.objects;
CREATE POLICY "Users delete own project videos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'project-videos'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );
