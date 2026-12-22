# Simplify.dev — Studio Portfolio & CMS Platform

Full-stack software development studio portfolio and content management platform built for **Simplify.dev** (founded by **Stephen Chigbu**).

## Architecture

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4 (CSS variable theme system: `dark` default, `light`, and `slate`), React Router v7, Lucide Icons.
- **Backend**: Node.js + Express (`server.ts`) with Zod validation, Helmet security headers, rate limiting, Multer image uploads (JPEG/PNG/WebP with magic-byte verification), and HMAC-SHA256 JWT authentication with `bcryptjs` password hashing.
- **Persistence**: Atomic, serialized document store (`data/simplify-db.json`) pre-seeded non-destructively on first run with Simplify.dev studio content and the three showcase projects (`FINORA`, `HAVENCRAFT`, and `INVMAN`). Uploaded images are stored on disk in `data/uploads/` (or `UPLOAD_DIR`).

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

## First-Run Admin Setup

1. Open `/admin`.
2. If no administrator account exists and `ADMIN_INITIAL_PASSWORD` is unset, a one-time setup form lets you create your administrator email and password. Once created, public setup is permanently disabled.
3. Alternatively, set `ADMIN_INITIAL_EMAIL` and `ADMIN_INITIAL_PASSWORD` in your environment variables before starting the server.

## Environment Variables

See `.env.example`:

- `APP_URL` — Public base URL used for canonical URLs, `sitemap.xml`, and `robots.txt`.
- `ADMIN_INITIAL_EMAIL` / `ADMIN_INITIAL_PASSWORD` — Optional server-managed admin credentials.
- `UPLOAD_DIR` — Optional directory path for uploaded media assets.
- `MONGODB_URI` — Optional placeholder if you later swap `server/db.ts` to a MongoDB/Mongoose adapter.

## Key Capabilities

- Public website: Homepage, Selected Work (with category filtering & search), full Case Study pages (with click-to-expand image lightbox), Services, About, Contact enquiry form, Privacy Policy, and Terms of Service.
- Admin dashboard (`/admin`): Overview, Projects (full CRUD, duplicate, draft/publish, feature toggle, reorder, live preview, gallery manager), Services, Homepage, About, Process, Enquiries inbox, Media Library (validated image uploads), SEO Settings, Website Settings (contact email, social links, themes, nav visibility, legal policies), and Account Settings (password change & logout).
- Dynamic `/sitemap.xml` and `/robots.txt`.
