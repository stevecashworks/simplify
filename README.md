# Simplify.dev — Studio Portfolio & CMS Platform

Full-stack software development studio portfolio and content management platform built for **Simplify.dev** (founded by **Stephen Chigbu**).

## Architecture

- **Framework**: Next.js 16 (App Router) with React 19, TypeScript, Tailwind CSS v4 (CSS variable theme system: `dark` default, `light`, and `slate`), Three.js, Framer Motion, and Lucide Icons.
- **API & Auth**: Native Next.js App Router API routes (`/app/api/[...path]/route.ts`) with Zod validation, sliding-window rate limiting, and HMAC-SHA256 JWT authentication with `bcryptjs` password hashing.
- **Persistence**: MongoDB (`MONGODB_URI`, optional `MONGODB_DB_NAME`) storing studio state and media URLs only (no binary blobs). When `MONGODB_URI` is unset, falls back to local JSON storage in `data/simplify-db.json` pre-seeded non-destructively with Simplify.dev studio content and the showcase projects.
- **Media Storage**: Direct signed browser uploads to **Cloudinary** (images up to 10 MB, hover preview videos up to 50 MB) with server-side asset deletion.

## Running Locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm start
```

## Deploying to Vercel

1. Push the repository to GitHub and import it in Vercel.
2. Set **Framework Preset** to **Next.js** (no `vercel.json` needed).
3. Configure the environment variables listed in `.env.example` and deploy.

## First-Run Admin Setup

1. Open `/admin`.
2. If no administrator account exists and `ADMIN_INITIAL_PASSWORD` is unset, a one-time setup form lets you create your administrator email and password. Once created, public setup is permanently disabled.
3. Alternatively, set `ADMIN_INITIAL_EMAIL` and `ADMIN_INITIAL_PASSWORD` in your environment variables before starting the server.

## Environment Variables

See `.env.example`:

- `APP_URL` — Public base URL used for canonical URLs, `sitemap.xml`, and `robots.txt`.
- `ADMIN_INITIAL_EMAIL` / `ADMIN_INITIAL_PASSWORD` — Optional server-managed admin credentials.
- `JWT_SECRET` — Secret (16+ chars) used to sign admin session tokens.
- `MONGODB_URI` / `MONGODB_DB_NAME` — MongoDB connection string and optional database name.
- `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_FOLDER` — Cloudinary credentials for direct image and video uploads.

## Key Capabilities

- Public website: Homepage (with full-bleed swaying laptop & rocket 3D scene and slow-typing headline), Selected Work (with category filtering, search, and hover slow-play video previews), full Case Study pages (with click-to-expand lightbox), Services, About, Contact enquiry form, Privacy Policy, and Terms of Service.
- Admin dashboard (`/admin`): Overview, Projects (full CRUD, duplicate, draft/publish, feature toggle, reorder, paired cover/gallery image & video previews), Services, Homepage, About, Process, Enquiries inbox, Media Library (Cloudinary direct uploads with progress ring), SEO Settings, Website Settings, and Account Settings.
- Dynamic `/sitemap.xml` and `/robots.txt`.
