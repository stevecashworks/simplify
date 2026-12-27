import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { type NextRequest, NextResponse } from 'next/server';
import {
  constantTimeStringEqual,
  hashPassword,
  revokeToken,
  sanitizeAdminUser,
  signToken,
  verifyAdminRequest,
  verifyPassword,
} from '../../../server/auth.ts';
import { mutateDb, readDb } from '../../../server/db.ts';
import type { AdminUser, MediaAsset, Project, Service } from '../../../server/types.ts';
import {
  aboutUpdateSchema,
  changePasswordSchema,
  enquiryInputSchema,
  enquiryUpdateSchema,
  homepageUpdateSchema,
  loginSchema,
  mediaRegisterSchema,
  mediaSignSchema,
  processInputSchema,
  processUpdateSchema,
  projectInputSchema,
  projectUpdateSchema,
  reorderSchema,
  serviceInputSchema,
  serviceUpdateSchema,
  settingsUpdateSchema,
  setupAdminSchema,
  slugify,
} from '../../../server/validation.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : process.env.VERCEL
    ? path.join('/tmp', 'simplify-uploads')
    : path.resolve(process.cwd(), 'data', 'uploads');

// --- Lightweight in-memory sliding-window rate limiter ---

const rateBuckets = new Map<string, number[]>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    rateBuckets.clear();
  }
  const existing = rateBuckets.get(key) || [];
  const active = existing.filter((ts) => now - ts < windowMs);
  if (active.length >= maxRequests) {
    rateBuckets.set(key, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(key, active);
  return true;
}

// --- Helpers ---

function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return {};
  }
}

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_INITIAL_PASSWORD || '').trim();
}

function getEnvAdminEmail(): string {
  return (process.env.ADMIN_INITIAL_EMAIL || 'admin@simplify.dev').trim().toLowerCase();
}

function ensureUniqueSlug(projects: Project[], baseSlug: string, excludeId?: string): string {
  const clean = slugify(baseSlug) || 'project';
  let candidate = clean;
  let counter = 2;
  while (projects.some((p) => p.id !== excludeId && p.slug.toLowerCase() === candidate.toLowerCase())) {
    candidate = `${clean}-${counter}`;
    counter += 1;
  }
  return candidate;
}

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  const baseFolder =
    (process.env.CLOUDINARY_FOLDER || 'simplify-studio')
      .trim()
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-zA-Z0-9/_-]/g, '-') || 'simplify-studio';
  return { cloudName, apiKey, apiSecret, baseFolder };
}

function signCloudinaryParams(params: Record<string, string | number>, apiSecret: string): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
}

async function destroyCloudinaryAsset(
  publicId: string,
  resourceType: 'image' | 'video'
): Promise<boolean> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret || !publicId) {
    return false;
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams({ public_id: publicId, timestamp }, apiSecret);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: apiKey,
    signature,
  });
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/destroy`,
    { method: 'POST', body }
  );
  return response.ok;
}

// --- Public API dispatcher ---

async function handlePublic(req: NextRequest, method: string, rest: string[]): Promise<NextResponse> {
  const route = rest.join('/');
  const sp = req.nextUrl.searchParams;

  if (method === 'GET' && route === 'settings') {
    const db = await readDb();
    return json(db.settings);
  }

  if (method === 'GET' && route === 'homepage') {
    const db = await readDb();
    return json(db.homepage);
  }

  if (method === 'GET' && route === 'projects') {
    const db = await readDb();
    const featuredOnly = sp.get('featured') === 'true';
    const category = (sp.get('category') || '').trim().toLowerCase();
    const search = (sp.get('search') || '').trim().toLowerCase();

    let items = db.projects
      .filter((p) => p.status === 'published')
      .sort((a, b) => a.order - b.order);

    if (featuredOnly) {
      items = items.filter((p) => p.featured);
    }
    if (category && category !== 'all') {
      items = items.filter((p) => p.category.toLowerCase() === category);
    }
    if (search) {
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.shortDescription.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search) ||
          p.technologies.some((t) => t.toLowerCase().includes(search))
      );
    }

    return json(items);
  }

  if (method === 'GET' && rest[0] === 'projects' && rest.length === 2) {
    const slug = decodeURIComponent(rest[1] || '').trim().toLowerCase();
    const db = await readDb();
    const project = db.projects.find((p) => p.slug.toLowerCase() === slug && p.status === 'published');
    if (!project) {
      return json({ error: 'Project not found' }, 404);
    }

    const related = db.projects
      .filter((p) => p.status === 'published' && p.id !== project.id)
      .sort((a, b) => a.order - b.order)
      .slice(0, 3);

    return json({ project, related });
  }

  if (method === 'GET' && route === 'services') {
    const db = await readDb();
    const services = db.services.filter((s) => s.published).sort((a, b) => a.order - b.order);
    return json(services);
  }

  if (method === 'GET' && route === 'about') {
    const db = await readDb();
    return json(db.about);
  }

  if (method === 'GET' && route === 'process') {
    const db = await readDb();
    const steps = db.processSteps
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((step, index) => ({ ...step, stepNumber: index + 1 }));
    return json(steps);
  }

  if (method === 'POST' && route === 'enquiries') {
    const ip = getClientIp(req);
    if (!checkRateLimit(`enq:${ip}`, 12, 15 * 60 * 1000)) {
      return json(
        { error: 'Too many enquiries submitted recently. Please wait a few minutes and try again.' },
        429
      );
    }

    const body = await readJsonBody(req);
    const parsed = enquiryInputSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        {
          error: parsed.error.issues[0]?.message || 'Please review the form fields and try again.',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        400
      );
    }

    // Silent honeypot rejection for automated spam bots
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return json({ ok: true, message: 'Thank you. Your enquiry has been recorded.' }, 201);
    }

    const now = new Date().toISOString();
    const entry = await mutateDb((db) => {
      const record = {
        id: `enq-${crypto.randomUUID()}`,
        name: parsed.data.name,
        email: parsed.data.email,
        company: parsed.data.company || '',
        projectType: parsed.data.projectType,
        budgetRange: parsed.data.budgetRange || '',
        message: parsed.data.message,
        status: 'unread' as const,
        createdAt: now,
        updatedAt: now,
      };
      db.enquiries.unshift(record);
      return record;
    });

    return json(
      {
        ok: true,
        id: entry.id,
        message: 'Your enquiry has been saved for review by Simplify.dev.',
      },
      201
    );
  }

  return json({ error: 'API route not found' }, 404);
}

// --- Admin API dispatcher ---

async function handleAdmin(req: NextRequest, method: string, rest: string[]): Promise<NextResponse> {
  const route = rest.join('/');
  const sp = req.nextUrl.searchParams;
  const ip = getClientIp(req);

  // Unauthenticated auth routes
  if (method === 'GET' && route === 'auth/setup-status') {
    const db = await readDb();
    const envManaged = getEnvAdminPassword().length > 0;
    const needsSetup = !envManaged && db.adminUsers.length === 0;
    return json({ needsSetup, envManaged });
  }

  if (method === 'POST' && route === 'auth/setup') {
    if (!checkRateLimit(`auth:${ip}`, 25, 15 * 60 * 1000)) {
      return json({ error: 'Too many authentication attempts. Please try again later.' }, 429);
    }
    if (getEnvAdminPassword().length > 0) {
      return json({ error: 'Admin account is managed by server environment configuration.' }, 403);
    }

    const body = await readJsonBody(req);
    const parsed = setupAdminSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields' }, 400);
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const now = new Date().toISOString();

    const created = await mutateDb((db) => {
      if (db.adminUsers.length > 0) {
        return null;
      }
      const user: AdminUser = {
        id: `adm-${crypto.randomUUID()}`,
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        tokenVersion: 1,
        createdAt: now,
        updatedAt: now,
      };
      db.adminUsers.push(user);
      return user;
    });

    if (!created) {
      return json({ error: 'Admin account has already been configured.' }, 409);
    }

    const token = signToken(created);
    return json({ token, user: sanitizeAdminUser(created) }, 201);
  }

  if (method === 'POST' && route === 'auth/login') {
    if (!checkRateLimit(`auth:${ip}`, 25, 15 * 60 * 1000)) {
      return json({ error: 'Too many authentication attempts. Please try again later.' }, 429);
    }

    const body = await readJsonBody(req);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid login details' }, 400);
    }

    const email = parsed.data.email.toLowerCase();
    const envPassword = getEnvAdminPassword();
    const db = await readDb();

    if (envPassword.length > 0 && constantTimeStringEqual(parsed.data.password, envPassword)) {
      const targetEmail = email || getEnvAdminEmail();
      const existing = db.adminUsers.find((u) => u.email === targetEmail) || db.adminUsers[0];
      if (existing) {
        const token = signToken(existing);
        return json({ token, user: sanitizeAdminUser(existing) });
      }
      const passwordHash = await hashPassword(envPassword);
      const now = new Date().toISOString();
      const created = await mutateDb((draft) => {
        const user: AdminUser = {
          id: `adm-${crypto.randomUUID()}`,
          name: 'Stephen Chigbu',
          email: getEnvAdminEmail(),
          passwordHash,
          tokenVersion: 1,
          createdAt: now,
          updatedAt: now,
        };
        draft.adminUsers.push(user);
        return user;
      });
      const token = signToken(created);
      return json({ token, user: sanitizeAdminUser(created) });
    }

    const user = db.adminUsers.find((u) => u.email === email);
    if (!user) {
      return json({ error: 'Invalid email or password.' }, 401);
    }

    const match = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!match) {
      return json({ error: 'Invalid email or password.' }, 401);
    }

    const token = signToken(user);
    return json({ token, user: sanitizeAdminUser(user) });
  }

  // All routes below require authenticated admin session
  const authCheck = await verifyAdminRequest(req);
  if (!authCheck.ok || !authCheck.auth) {
    return json({ error: authCheck.error || 'Authentication required' }, 401);
  }
  const { adminUser, tokenJti } = authCheck.auth;

  // --- Auth management ---
  if (method === 'POST' && route === 'auth/logout') {
    if (tokenJti) revokeToken(tokenJti);
    return json({ ok: true });
  }

  if (method === 'GET' && route === 'auth/me') {
    return json({ user: adminUser });
  }

  if (method === 'PATCH' && route === 'auth/password') {
    const body = await readJsonBody(req);
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid password input' }, 400);
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    const outcome = await mutateDb(async (db) => {
      const user = db.adminUsers.find((u) => u.id === adminUser.id);
      if (!user) return { ok: false as const, status: 404, error: 'Account not found' };

      const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
      if (!valid) {
        return { ok: false as const, status: 401, error: 'Current password is incorrect.' };
      }

      user.passwordHash = newHash;
      user.tokenVersion += 1;
      user.updatedAt = new Date().toISOString();
      return { ok: true as const, user };
    });

    if (!outcome.ok) {
      return json({ error: outcome.error }, outcome.status);
    }

    if (tokenJti) revokeToken(tokenJti);
    const token = signToken(outcome.user);
    return json({ ok: true, token, user: sanitizeAdminUser(outcome.user) });
  }

  // --- Overview ---
  if (method === 'GET' && route === 'overview') {
    const db = await readDb();
    const publishedProjects = db.projects.filter((p) => p.status === 'published').length;
    const draftProjects = db.projects.filter((p) => p.status === 'draft').length;
    const unreadEnquiries = db.enquiries.filter((e) => e.status === 'unread').length;
    const recentEnquiries = db.enquiries.slice(0, 5);
    const recentProjects = db.projects
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    return json({
      stats: {
        totalProjects: db.projects.length,
        publishedProjects,
        draftProjects,
        totalServices: db.services.length,
        totalEnquiries: db.enquiries.length,
        unreadEnquiries,
        totalMedia: db.media.length,
      },
      recentEnquiries,
      recentProjects,
    });
  }

  // --- Projects CRUD ---
  if (method === 'GET' && route === 'projects') {
    const db = await readDb();
    const search = (sp.get('search') || '').trim().toLowerCase();
    const status = (sp.get('status') || '').trim().toLowerCase();
    const category = (sp.get('category') || '').trim().toLowerCase();

    let items = db.projects.slice().sort((a, b) => a.order - b.order);
    if (status === 'published' || status === 'draft') {
      items = items.filter((p) => p.status === status);
    }
    if (category && category !== 'all') {
      items = items.filter((p) => p.category.toLowerCase() === category);
    }
    if (search) {
      items = items.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.slug.toLowerCase().includes(search) ||
          p.category.toLowerCase().includes(search)
      );
    }
    return json(items);
  }

  if (method === 'POST' && route === 'projects') {
    const body = await readJsonBody(req);
    const parsed = projectInputSchema.safeParse(body);
    if (!parsed.success) {
      return json(
        {
          error: parsed.error.issues[0]?.message || 'Invalid project data',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        400
      );
    }

    const now = new Date().toISOString();
    const created = await mutateDb((db) => {
      const slug = ensureUniqueSlug(db.projects, parsed.data.slug || parsed.data.title);
      const nextOrder =
        parsed.data.order !== undefined
          ? parsed.data.order
          : db.projects.reduce((max, p) => Math.max(max, p.order), -1) + 1;

      const project: Project = {
        id: `proj-${crypto.randomUUID()}`,
        title: parsed.data.title,
        slug,
        category: parsed.data.category,
        shortDescription: parsed.data.shortDescription,
        overview: parsed.data.overview,
        problem: parsed.data.problem,
        solution: parsed.data.solution,
        features: parsed.data.features,
        technologies: parsed.data.technologies,
        coverImage: parsed.data.coverImage,
        coverVideo: parsed.data.coverVideo,
        coverAlt: parsed.data.coverAlt,
        gallery: parsed.data.gallery.map((g, i) => ({ ...g, order: i })),
        liveDemoUrl: parsed.data.liveDemoUrl,
        sourceCodeUrl: parsed.data.sourceCodeUrl,
        attribution: parsed.data.attribution,
        disclaimer: parsed.data.disclaimer,
        outcome: parsed.data.outcome,
        engineeringHighlights: parsed.data.engineeringHighlights,
        featured: parsed.data.featured,
        status: parsed.data.status,
        order: nextOrder,
        seoTitle: parsed.data.seoTitle,
        seoDescription: parsed.data.seoDescription,
        socialImage: parsed.data.socialImage,
        createdAt: now,
        updatedAt: now,
      };
      db.projects.push(project);
      return project;
    });

    return json(created, 201);
  }

  if (method === 'PATCH' && route === 'projects/reorder') {
    const body = await readJsonBody(req);
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: 'Invalid order list' }, 400);
    }

    const updated = await mutateDb((db) => {
      const orderMap = new Map<string, number>();
      parsed.data.orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      let fallback = parsed.data.orderedIds.length;
      db.projects.forEach((p) => {
        p.order = orderMap.has(p.id) ? orderMap.get(p.id)! : fallback++;
      });
      db.projects.sort((a, b) => a.order - b.order);
      return db.projects;
    });
    return json(updated);
  }

  if (rest[0] === 'projects' && rest.length === 2) {
    const projectId = rest[1];
    if (method === 'GET') {
      const db = await readDb();
      const project = db.projects.find((p) => p.id === projectId);
      if (!project) return json({ error: 'Project not found' }, 404);
      return json(project);
    }

    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const parsed = projectUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return json(
          {
            error: parsed.error.issues[0]?.message || 'Invalid project update',
            fieldErrors: parsed.error.flatten().fieldErrors,
          },
          400
        );
      }

      const updated = await mutateDb((db) => {
        const index = db.projects.findIndex((p) => p.id === projectId);
        if (index === -1) return null;
        const existing = db.projects[index];
        const nextSlug =
          parsed.data.slug !== undefined && parsed.data.slug.length > 0
            ? ensureUniqueSlug(db.projects, parsed.data.slug, existing.id)
            : existing.slug;

        const merged: Project = {
          ...existing,
          ...parsed.data,
          id: existing.id,
          slug: nextSlug,
          gallery: parsed.data.gallery
            ? parsed.data.gallery.map((g, i) => ({ ...g, order: i }))
            : existing.gallery,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        };
        db.projects[index] = merged;
        return merged;
      });
      if (!updated) return json({ error: 'Project not found' }, 404);
      return json(updated);
    }

    if (method === 'DELETE') {
      const deleted = await mutateDb((db) => {
        const idx = db.projects.findIndex((p) => p.id === projectId);
        if (idx === -1) return false;
        db.projects.splice(idx, 1);
        return true;
      });
      if (!deleted) return json({ error: 'Project not found' }, 404);
      return json({ ok: true });
    }
  }

  if (rest[0] === 'projects' && rest.length === 3) {
    const projectId = rest[1];
    const action = rest[2];

    if (method === 'POST' && action === 'duplicate') {
      const now = new Date().toISOString();
      const copy = await mutateDb((db) => {
        const source = db.projects.find((p) => p.id === projectId);
        if (!source) return null;
        const slug = ensureUniqueSlug(db.projects, `${source.slug}-copy`);
        const nextOrder = db.projects.reduce((max, p) => Math.max(max, p.order), -1) + 1;
        const duplicated: Project = {
          ...source,
          id: `proj-${crypto.randomUUID()}`,
          title: `${source.title} (Copy)`,
          slug,
          status: 'draft',
          featured: false,
          order: nextOrder,
          createdAt: now,
          updatedAt: now,
        };
        db.projects.push(duplicated);
        return duplicated;
      });
      if (!copy) return json({ error: 'Project not found' }, 404);
      return json(copy, 201);
    }

    if (method === 'PATCH' && action === 'publish') {
      const body = (await readJsonBody(req)) as { status?: string };
      const status = body?.status === 'published' ? 'published' : 'draft';
      const updated = await mutateDb((db) => {
        const project = db.projects.find((p) => p.id === projectId);
        if (!project) return null;
        project.status = status;
        project.updatedAt = new Date().toISOString();
        return project;
      });
      if (!updated) return json({ error: 'Project not found' }, 404);
      return json(updated);
    }

    if (method === 'PATCH' && action === 'feature') {
      const body = (await readJsonBody(req)) as { featured?: boolean };
      const featured = Boolean(body?.featured);
      const updated = await mutateDb((db) => {
        const project = db.projects.find((p) => p.id === projectId);
        if (!project) return null;
        project.featured = featured;
        project.updatedAt = new Date().toISOString();
        return project;
      });
      if (!updated) return json({ error: 'Project not found' }, 404);
      return json(updated);
    }
  }

  // --- Services CRUD ---
  if (method === 'GET' && route === 'services') {
    const db = await readDb();
    return json(db.services.slice().sort((a, b) => a.order - b.order));
  }

  if (method === 'POST' && route === 'services') {
    const body = await readJsonBody(req);
    const parsed = serviceInputSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid service data' }, 400);
    }
    const now = new Date().toISOString();
    const created = await mutateDb((db) => {
      const nextOrder =
        parsed.data.order !== undefined
          ? parsed.data.order
          : db.services.reduce((max, s) => Math.max(max, s.order), -1) + 1;
      const item: Service = {
        id: `srv-${crypto.randomUUID()}`,
        title: parsed.data.title,
        description: parsed.data.description,
        details: parsed.data.details,
        icon: parsed.data.icon,
        ctaLabel: parsed.data.ctaLabel,
        ctaLink: parsed.data.ctaLink,
        published: parsed.data.published,
        order: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      db.services.push(item);
      return item;
    });
    return json(created, 201);
  }

  if (method === 'PATCH' && route === 'services/reorder') {
    const body = await readJsonBody(req);
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: 'Invalid order list' }, 400);
    }
    const updated = await mutateDb((db) => {
      const map = new Map<string, number>();
      parsed.data.orderedIds.forEach((id, i) => map.set(id, i));
      let fallback = parsed.data.orderedIds.length;
      db.services.forEach((s) => {
        s.order = map.has(s.id) ? map.get(s.id)! : fallback++;
      });
      db.services.sort((a, b) => a.order - b.order);
      return db.services;
    });
    return json(updated);
  }

  if (rest[0] === 'services' && rest.length === 2) {
    const serviceId = rest[1];
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const parsed = serviceUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return json({ error: parsed.error.issues[0]?.message || 'Invalid service update' }, 400);
      }
      const updated = await mutateDb((db) => {
        const idx = db.services.findIndex((s) => s.id === serviceId);
        if (idx === -1) return null;
        db.services[idx] = {
          ...db.services[idx],
          ...parsed.data,
          id: db.services[idx].id,
          updatedAt: new Date().toISOString(),
        };
        return db.services[idx];
      });
      if (!updated) return json({ error: 'Service not found' }, 404);
      return json(updated);
    }

    if (method === 'DELETE') {
      const deleted = await mutateDb((db) => {
        const idx = db.services.findIndex((s) => s.id === serviceId);
        if (idx === -1) return false;
        db.services.splice(idx, 1);
        return true;
      });
      if (!deleted) return json({ error: 'Service not found' }, 404);
      return json({ ok: true });
    }
  }

  // --- Homepage & About ---
  if (method === 'GET' && route === 'homepage') {
    const db = await readDb();
    return json(db.homepage);
  }

  if (method === 'PATCH' && route === 'homepage') {
    const body = await readJsonBody(req);
    const parsed = homepageUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid homepage content' }, 400);
    }
    const updated = await mutateDb((db) => {
      db.homepage = { ...parsed.data, updatedAt: new Date().toISOString() };
      return db.homepage;
    });
    return json(updated);
  }

  if (method === 'GET' && route === 'about') {
    const db = await readDb();
    return json(db.about);
  }

  if (method === 'PATCH' && route === 'about') {
    const body = await readJsonBody(req);
    const parsed = aboutUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid about content' }, 400);
    }
    const updated = await mutateDb((db) => {
      db.about = { ...parsed.data, updatedAt: new Date().toISOString() };
      return db.about;
    });
    return json(updated);
  }

  // --- Process Steps ---
  if (method === 'GET' && route === 'process') {
    const db = await readDb();
    return json(db.processSteps.slice().sort((a, b) => a.order - b.order));
  }

  if (method === 'POST' && route === 'process') {
    const body = await readJsonBody(req);
    const parsed = processInputSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid process step' }, 400);
    }
    const now = new Date().toISOString();
    const created = await mutateDb((db) => {
      const nextOrder = db.processSteps.reduce((max, s) => Math.max(max, s.order), -1) + 1;
      const step = {
        id: `proc-${crypto.randomUUID()}`,
        stepNumber: nextOrder + 1,
        title: parsed.data.title,
        description: parsed.data.description,
        order: nextOrder,
        createdAt: now,
        updatedAt: now,
      };
      db.processSteps.push(step);
      return step;
    });
    return json(created, 201);
  }

  if (method === 'PATCH' && route === 'process/reorder') {
    const body = await readJsonBody(req);
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: 'Invalid order list' }, 400);
    }
    const updated = await mutateDb((db) => {
      const map = new Map<string, number>();
      parsed.data.orderedIds.forEach((id, i) => map.set(id, i));
      let fallback = parsed.data.orderedIds.length;
      db.processSteps.forEach((s) => {
        s.order = map.has(s.id) ? map.get(s.id)! : fallback++;
      });
      db.processSteps.sort((a, b) => a.order - b.order);
      db.processSteps.forEach((s, i) => {
        s.stepNumber = i + 1;
      });
      return db.processSteps;
    });
    return json(updated);
  }

  if (rest[0] === 'process' && rest.length === 2) {
    const stepId = rest[1];
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const parsed = processUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return json({ error: parsed.error.issues[0]?.message || 'Invalid process step update' }, 400);
      }
      const updated = await mutateDb((db) => {
        const idx = db.processSteps.findIndex((s) => s.id === stepId);
        if (idx === -1) return null;
        db.processSteps[idx] = {
          ...db.processSteps[idx],
          ...parsed.data,
          id: db.processSteps[idx].id,
          updatedAt: new Date().toISOString(),
        };
        return db.processSteps[idx];
      });
      if (!updated) return json({ error: 'Process step not found' }, 404);
      return json(updated);
    }

    if (method === 'DELETE') {
      const deleted = await mutateDb((db) => {
        const idx = db.processSteps.findIndex((s) => s.id === stepId);
        if (idx === -1) return false;
        db.processSteps.splice(idx, 1);
        db.processSteps.sort((a, b) => a.order - b.order);
        db.processSteps.forEach((s, i) => {
          s.order = i;
          s.stepNumber = i + 1;
        });
        return true;
      });
      if (!deleted) return json({ error: 'Process step not found' }, 404);
      return json({ ok: true });
    }
  }

  // --- Enquiries ---
  if (method === 'GET' && route === 'enquiries') {
    const db = await readDb();
    const status = (sp.get('status') || '').trim().toLowerCase();
    const search = (sp.get('search') || '').trim().toLowerCase();
    let items = db.enquiries.slice();
    if (status === 'unread' || status === 'read' || status === 'archived') {
      items = items.filter((e) => e.status === status);
    }
    if (search) {
      items = items.filter(
        (e) =>
          e.name.toLowerCase().includes(search) ||
          e.email.toLowerCase().includes(search) ||
          e.company.toLowerCase().includes(search) ||
          e.projectType.toLowerCase().includes(search) ||
          e.message.toLowerCase().includes(search)
      );
    }
    return json(items);
  }

  if (rest[0] === 'enquiries' && rest.length === 2) {
    const enquiryId = rest[1];
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const parsed = enquiryUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return json({ error: 'Invalid status' }, 400);
      }
      const updated = await mutateDb((db) => {
        const item = db.enquiries.find((e) => e.id === enquiryId);
        if (!item) return null;
        item.status = parsed.data.status;
        item.updatedAt = new Date().toISOString();
        return item;
      });
      if (!updated) return json({ error: 'Enquiry not found' }, 404);
      return json(updated);
    }

    if (method === 'DELETE') {
      const deleted = await mutateDb((db) => {
        const idx = db.enquiries.findIndex((e) => e.id === enquiryId);
        if (idx === -1) return false;
        db.enquiries.splice(idx, 1);
        return true;
      });
      if (!deleted) return json({ error: 'Enquiry not found' }, 404);
      return json({ ok: true });
    }
  }

  // --- Media Library (Cloudinary) ---
  if (method === 'GET' && route === 'media') {
    const db = await readDb();
    const search = (sp.get('search') || '').trim().toLowerCase();
    const typeFilter = (sp.get('type') || '').trim().toLowerCase();
    let items = db.media
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (typeFilter === 'image' || typeFilter === 'video') {
      items = items.filter(
        (m) => (m.resourceType || (m.mimeType.startsWith('video/') ? 'video' : 'image')) === typeFilter
      );
    }
    if (search) {
      items = items.filter(
        (m) =>
          m.originalName.toLowerCase().includes(search) ||
          m.alt.toLowerCase().includes(search) ||
          m.filename.toLowerCase().includes(search)
      );
    }
    return json(items);
  }

  if (method === 'POST' && route === 'media/sign') {
    const body = await readJsonBody(req);
    const parsed = mediaSignSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid media resource type.' }, 400);
    }

    const { cloudName, apiKey, apiSecret, baseFolder } = getCloudinaryConfig();
    if (!cloudName || !apiKey || !apiSecret) {
      return json(
        {
          error:
            'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your environment variables.',
        },
        503
      );
    }

    const resourceType = parsed.data.resourceType;
    const folder = `${baseFolder}/${resourceType === 'video' ? 'videos' : 'images'}`;
    const publicId = crypto.randomUUID();
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signCloudinaryParams({ folder, public_id: publicId, timestamp }, apiSecret);

    return json({
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      publicId,
      resourceType,
      uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    });
  }

  if (method === 'POST' && route === 'media/register') {
    const body = await readJsonBody(req);
    const parsed = mediaRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid media metadata.' }, 400);
    }

    const originalSafe = path
      .basename(parsed.data.originalName)
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 120);

    const asset = await mutateDb((db) => {
      const record: MediaAsset = {
        id: `med-${crypto.randomUUID()}`,
        filename: parsed.data.filename,
        originalName: originalSafe || parsed.data.filename,
        url: parsed.data.url,
        mimeType: parsed.data.mimeType,
        sizeBytes: parsed.data.sizeBytes,
        width: parsed.data.width,
        height: parsed.data.height,
        duration: parsed.data.duration,
        alt: parsed.data.alt.trim().slice(0, 200) || originalSafe || parsed.data.filename,
        resourceType: parsed.data.resourceType,
        publicId: parsed.data.publicId,
        source: 'uploaded',
        createdAt: new Date().toISOString(),
      };
      db.media.unshift(record);
      return record;
    });

    return json(asset, 201);
  }

  if (method === 'POST' && route === 'media') {
    return json(
      { error: 'Direct server uploads are disabled. Images and videos upload directly to Cloudinary.' },
      410
    );
  }

  if (method === 'DELETE' && rest[0] === 'media' && rest.length === 2) {
    const mediaId = rest[1];
    const removed = await mutateDb((db) => {
      const idx = db.media.findIndex((m) => m.id === mediaId);
      if (idx === -1) return null;
      const [item] = db.media.splice(idx, 1);
      return item;
    });

    if (!removed) {
      return json({ error: 'Media item not found' }, 404);
    }

    let cloudinaryDeleted = false;
    if (removed.source === 'uploaded') {
      if (removed.publicId) {
        const resourceType =
          removed.resourceType || (removed.mimeType.startsWith('video/') ? 'video' : 'image');
        cloudinaryDeleted = await destroyCloudinaryAsset(removed.publicId, resourceType).catch(
          () => false
        );
      } else {
        const resolved = path.resolve(UPLOADS_DIR, path.basename(removed.filename));
        if (resolved.startsWith(UPLOADS_DIR + path.sep)) {
          await fs.unlink(resolved).catch(() => {});
        }
      }
    }

    return json({ ok: true, cloudinaryDeleted });
  }

  // --- Website & SEO Settings ---
  if (method === 'GET' && route === 'settings') {
    const db = await readDb();
    return json(db.settings);
  }

  if (method === 'PATCH' && route === 'settings') {
    const body = await readJsonBody(req);
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload' }, 400);
    }
    const updated = await mutateDb((db) => {
      db.settings = { ...parsed.data, updatedAt: new Date().toISOString() };
      return db.settings;
    });
    return json(updated);
  }

  return json({ error: 'API route not found' }, 404);
}

// --- Entrypoint ---

async function dispatch(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  try {
    const { path: segments = [] } = await context.params;
    const method = req.method.toUpperCase();

    if (segments[0] === 'public') {
      return await handlePublic(req, method, segments.slice(1));
    }

    if (segments[0] === 'admin') {
      return await handleAdmin(req, method, segments.slice(1));
    }

    return json({ error: 'API route not found' }, 404);
  } catch (err) {
    console.error('API route error:', err);
    return json({ error: 'Internal server error' }, 500);
  }
}

export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
