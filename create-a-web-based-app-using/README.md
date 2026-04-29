# PDF to Excel Transcript

Production-ready Next.js app for uploading a PDF, extracting text on the server, and downloading an Excel workbook. The app uses the Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui-style components, Supabase Auth, and a Supabase Postgres table for conversion history.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui component conventions
- Supabase Auth and Postgres
- Vercel-ready server route for PDF to Excel conversion

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project.

3. Copy the example environment file:

   ```bash
   cp .env.example .env.local
   ```

4. Fill in `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   MAX_PDF_UPLOAD_MB=4
   ```

5. In Supabase, run this SQL in the SQL editor:

   ```sql
   create table if not exists public.pdf_jobs (
     id uuid primary key default gen_random_uuid(),
     user_id uuid not null references auth.users(id) on delete cascade,
     file_name text not null,
     file_size integer not null default 0,
     line_count integer not null default 0,
     status text not null default 'completed' check (status in ('completed', 'failed')),
     error text,
     created_at timestamptz not null default now()
   );

   alter table public.pdf_jobs enable row level security;

   create policy "Users can read their own pdf jobs"
     on public.pdf_jobs
     for select
     to authenticated
     using (auth.uid() = user_id);

   create policy "Users can insert their own pdf jobs"
     on public.pdf_jobs
     for insert
     to authenticated
     with check (auth.uid() = user_id);
   ```

6. Enable email/password auth in Supabase Auth. Magic links are supported too.

7. Start the app:

   ```bash
   npm run dev
   ```

8. Open `http://localhost:3000`.

## How Conversion Works

The browser sends the selected PDF to `app/api/transcribe/route.ts`. The route validates the signed-in user, extracts embedded PDF text with `pdf-parse`, builds an `.xlsx` file with `xlsx`, records the conversion in Supabase, and streams the Excel workbook back to the browser.

This extracts text from machine-readable PDFs. Scanned or image-only PDFs need OCR before text can be exported.

## Environment Variables

| Name | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon key used by browser and server clients. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Local or production app URL for auth redirects. |
| `MAX_PDF_UPLOAD_MB` | Recommended | Server-side PDF size guard. Keep this below hosting request limits. |

## Vercel Deployment Notes

1. Push this repository to GitHub.
2. Create a new Vercel project from the GitHub repository.
3. Add the same environment variables in Vercel Project Settings.
4. Set `NEXT_PUBLIC_SITE_URL` to the deployed Vercel URL or your custom domain.
5. In Supabase Auth URL configuration, add:
   - `http://localhost:3000/auth/callback`
   - `https://your-vercel-domain.vercel.app/auth/callback`
   - Your custom domain callback URL, if used
6. Deploy with the default Vercel settings:
   - Build command: `npm run build`
   - Install command: `npm install`
   - Framework preset: Next.js

The conversion route is pinned to the Node.js runtime. For larger PDFs, upload to Supabase Storage first and process the file from storage instead of posting it through a serverless request body.

## Folder Structure

```text
app/
  api/transcribe/route.ts    PDF upload and Excel response route
  auth/                      Supabase auth callback and sign-out routes
  page.tsx                   Dashboard
components/
  ui/                        shadcn/ui-style primitives
  auth-form.tsx              Sign in, sign up, magic link
  upload-dropzone.tsx        PDF upload UI
lib/
  excel.ts                   Workbook generation
  pdf.ts                     PDF text extraction
  supabase/                  Browser, server, and middleware clients
types/
  database.ts                Supabase table types
```
