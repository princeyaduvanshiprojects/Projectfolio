# ProjectFolio

**Build. Showcase. Get Discovered.**

A dedicated student project showcase, discovery, and contributor recognition platform for engineering and technology students. Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod, Lucide React, and Supabase (Auth, PostgreSQL, Storage).

## Quick Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

3. **Apply Supabase database migrations & seed reference data:**
   Run these SQL scripts in order in your Supabase SQL Editor (or via Supabase CLI):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
   - `supabase/migrations/0003_storage_buckets.sql`
   - `supabase/seed.sql`

4. **Start the development server:**
   ```bash
   npm run dev
   ```

5. **Promote an administrator (optional):**
   After registering an account, run in Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE username = 'your-username';
   ```

## Security Highlights
- Strict Row Level Security (`0002_rls_policies.sql`) across every table
- Private bookmarks, pending contributor invitations, private profiles, and private/draft projects enforced in PostgreSQL
- Server-side Zod validation on every Server Action
- URL sanitization preventing `javascript:` / unsafe links
- Zero service-role credentials exposed to client bundles
- Storage uploads restricted to JPEG/PNG/WebP/GIF, max 5 MB, scoped to `<user_id>/`
