-- Optional public collaboration contact fields on user profiles.
-- Only shown publicly when the user explicitly chooses to fill them in.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS contact_email TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;
