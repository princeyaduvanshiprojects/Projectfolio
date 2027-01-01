-- Optional public social media links on user profiles.
-- Only shown publicly when the user explicitly chooses to fill them in.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS twitter_url TEXT,
  ADD COLUMN IF NOT EXISTS youtube_url TEXT;
