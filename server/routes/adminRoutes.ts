import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import {
  type AuthenticatedRequest,
  constantTimeStringEqual,
  hashPassword,
  requireAdmin,
  revokeToken,
  sanitizeAdminUser,
  signToken,
  verifyPassword,
} from '../auth.ts';
import { deleteMediaBlob, isMongoEnabled, mutateDb, readDb, saveMediaBlob } from '../db.ts';
import type { AdminUser, MediaAsset, Project, Service } from '../types.ts';
import {
  aboutUpdateSchema,
  changePasswordSchema,
  enquiryUpdateSchema,
  homepageUpdateSchema,
  loginSchema,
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
} from '../validation.ts';

export const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : process.env.VERCEL
    ? path.join('/tmp', 'simplify-uploads')
    : path.resolve(process.cwd(), 'data', 'uploads');

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
      cb(new Error('Only JPEG, PNG, and WebP images are supported.'));
      return;
    }
    cb(null, true);
  },
});

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' },
});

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

export const adminRouter = Router();

// --- Auth setup & login routes ---

adminRouter.get('/auth/setup-status', async (_req, res, next) => {
  try {
    const db = await readDb();
    const envManaged = getEnvAdminPassword().length > 0;
    const needsSetup = !envManaged && db.adminUsers.length === 0;
    res.json({ needsSetup, envManaged });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auth/setup', authRateLimiter, async (req, res, next) => {
  try {
    if (getEnvAdminPassword().length > 0) {
      res.status(403).json({ error: 'Admin account is managed by server environment configuration.' });
      return;
    }

    const parsed = setupAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid setup fields' });
      return;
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
      res.status(409).json({ error: 'Admin account has already been configured.' });
      return;
    }

    const token = signToken(created);
    res.status(201).json({
      token,
      user: sanitizeAdminUser(created),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auth/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login details' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const envPassword = getEnvAdminPassword();
    const db = await readDb();

    if (envPassword.length > 0 && constantTimeStringEqual(parsed.data.password, envPassword)) {
      const targetEmail = email || getEnvAdminEmail();
      const existing = db.adminUsers.find((u) => u.email === targetEmail) || db.adminUsers[0];
      if (existing) {
        const token = signToken(existing);
        res.json({ token, user: sanitizeAdminUser(existing) });
        return;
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
      res.json({ token, user: sanitizeAdminUser(created) });
      return;
    }

    const user = db.adminUsers.find((u) => u.email === email);
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const match = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeAdminUser(user) });
  } catch (err) {
    next(err);
  }
});

// All routes below require valid authenticated admin session
adminRouter.use(requireAdmin);

adminRouter.post('/auth/logout', (req: AuthenticatedRequest, res) => {
  if (req.tokenJti) {
    revokeToken(req.tokenJti);
  }
  res.json({ ok: true });
});

adminRouter.get('/auth/me', (req: AuthenticatedRequest, res) => {
  res.json({ user: req.adminUser });
});

adminRouter.patch('/auth/password', async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input' });
      return;
    }

    const userId = req.adminUser?.id;
    const newHash = await hashPassword(parsed.data.newPassword);

    const outcome = await mutateDb(async (db) => {
      const user = db.adminUsers.find((u) => u.id === userId);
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
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    if (req.tokenJti) revokeToken(req.tokenJti);
    const token = signToken(outcome.user);
    res.json({ ok: true, token, user: sanitizeAdminUser(outcome.user) });
  } catch (err) {
    next(err);
  }
});

// --- Overview ---

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const db = await readDb();
    const publishedProjects = db.projects.filter((p) => p.status === 'published').length;
    const draftProjects = db.projects.filter((p) => p.status === 'draft').length;
    const unreadEnquiries = db.enquiries.filter((e) => e.status === 'unread').length;
    const recentEnquiries = db.enquiries.slice(0, 5);
    const recentProjects = db.projects
      .slice()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    res.json({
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
  } catch (err) {
    next(err);
  }
});

// --- Projects CRUD ---

adminRouter.get('/projects', async (req, res, next) => {
  try {
    const db = await readDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';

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
    res.json(items);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/projects/:id', async (req, res, next) => {
  try {
    const db = await readDb();
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(project);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/projects', async (req, res, next) => {
  try {
    const parsed = projectInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid project data',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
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

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/projects/reorder', async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order list' });
      return;
    }

    const updated = await mutateDb((db) => {
      const orderMap = new Map<string, number>();
      parsed.data.orderedIds.forEach((id, idx) => orderMap.set(id, idx));
      let fallback = parsed.data.orderedIds.length;
      db.projects.forEach((p) => {
        if (orderMap.has(p.id)) {
          p.order = orderMap.get(p.id)!;
        } else {
          p.order = fallback++;
        }
      });
      db.projects.sort((a, b) => a.order - b.order);
      return db.projects;
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/projects/:id', async (req, res, next) => {
  try {
    const parsed = projectUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid project update',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await mutateDb((db) => {
      const index = db.projects.findIndex((p) => p.id === req.params.id);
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

    if (!updated) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/projects/:id/duplicate', async (req, res, next) => {
  try {
    const now = new Date().toISOString();
    const copy = await mutateDb((db) => {
      const source = db.projects.find((p) => p.id === req.params.id);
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

    if (!copy) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.status(201).json(copy);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/projects/:id/publish', async (req, res, next) => {
  try {
    const status = req.body?.status === 'published' ? 'published' : 'draft';
    const updated = await mutateDb((db) => {
      const project = db.projects.find((p) => p.id === req.params.id);
      if (!project) return null;
      project.status = status;
      project.updatedAt = new Date().toISOString();
      return project;
    });
    if (!updated) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/projects/:id/feature', async (req, res, next) => {
  try {
    const featured = Boolean(req.body?.featured);
    const updated = await mutateDb((db) => {
      const project = db.projects.find((p) => p.id === req.params.id);
      if (!project) return null;
      project.featured = featured;
      project.updatedAt = new Date().toISOString();
      return project;
    });
    if (!updated) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/projects/:id', async (req, res, next) => {
  try {
    const deleted = await mutateDb((db) => {
      const idx = db.projects.findIndex((p) => p.id === req.params.id);
      if (idx === -1) return false;
      db.projects.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Services CRUD ---

adminRouter.get('/services', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.services.slice().sort((a, b) => a.order - b.order));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/services', async (req, res, next) => {
  try {
    const parsed = serviceInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data' });
      return;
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
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/services/reorder', async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order list' });
      return;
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
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/services/:id', async (req, res, next) => {
  try {
    const parsed = serviceUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update' });
      return;
    }
    const updated = await mutateDb((db) => {
      const idx = db.services.findIndex((s) => s.id === req.params.id);
      if (idx === -1) return null;
      db.services[idx] = {
        ...db.services[idx],
        ...parsed.data,
        id: db.services[idx].id,
        updatedAt: new Date().toISOString(),
      };
      return db.services[idx];
    });
    if (!updated) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/services/:id', async (req, res, next) => {
  try {
    const deleted = await mutateDb((db) => {
      const idx = db.services.findIndex((s) => s.id === req.params.id);
      if (idx === -1) return false;
      db.services.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Service not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Homepage & About ---

adminRouter.get('/homepage', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.homepage);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/homepage', async (req, res, next) => {
  try {
    const parsed = homepageUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid homepage content' });
      return;
    }
    const updated = await mutateDb((db) => {
      db.homepage = {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      return db.homepage;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/about', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.about);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/about', async (req, res, next) => {
  try {
    const parsed = aboutUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid about content' });
      return;
    }
    const updated = await mutateDb((db) => {
      db.about = {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      return db.about;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

// --- Process Steps ---

adminRouter.get('/process', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.processSteps.slice().sort((a, b) => a.order - b.order));
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/process', async (req, res, next) => {
  try {
    const parsed = processInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid process step' });
      return;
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
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/process/reorder', async (req, res, next) => {
  try {
    const parsed = reorderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order list' });
      return;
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
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/process/:id', async (req, res, next) => {
  try {
    const parsed = processUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid process step update' });
      return;
    }
    const updated = await mutateDb((db) => {
      const idx = db.processSteps.findIndex((s) => s.id === req.params.id);
      if (idx === -1) return null;
      db.processSteps[idx] = {
        ...db.processSteps[idx],
        ...parsed.data,
        id: db.processSteps[idx].id,
        updatedAt: new Date().toISOString(),
      };
      return db.processSteps[idx];
    });
    if (!updated) {
      res.status(404).json({ error: 'Process step not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/process/:id', async (req, res, next) => {
  try {
    const deleted = await mutateDb((db) => {
      const idx = db.processSteps.findIndex((s) => s.id === req.params.id);
      if (idx === -1) return false;
      db.processSteps.splice(idx, 1);
      db.processSteps.sort((a, b) => a.order - b.order);
      db.processSteps.forEach((s, i) => {
        s.order = i;
        s.stepNumber = i + 1;
      });
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Process step not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Enquiries ---

adminRouter.get('/enquiries', async (req, res, next) => {
  try {
    const db = await readDb();
    const status = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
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
    res.json(items);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/enquiries/:id', async (req, res, next) => {
  try {
    const parsed = enquiryUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const updated = await mutateDb((db) => {
      const item = db.enquiries.find((e) => e.id === req.params.id);
      if (!item) return null;
      item.status = parsed.data.status;
      item.updatedAt = new Date().toISOString();
      return item;
    });
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/enquiries/:id', async (req, res, next) => {
  try {
    const deleted = await mutateDb((db) => {
      const idx = db.enquiries.findIndex((e) => e.id === req.params.id);
      if (idx === -1) return false;
      db.enquiries.splice(idx, 1);
      return true;
    });
    if (!deleted) {
      res.status(404).json({ error: 'Enquiry not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Media Library ---

adminRouter.get('/media', async (req, res, next) => {
  try {
    const db = await readDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    let items = db.media.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (search) {
      items = items.filter(
        (m) =>
          m.originalName.toLowerCase().includes(search) ||
          m.alt.toLowerCase().includes(search) ||
          m.filename.toLowerCase().includes(search)
      );
    }
    res.json(items);
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/media', upload.single('image'), async (req, res, next) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'Please select an image file (JPEG, PNG, or WebP).' });
      return;
    }

    const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
    if (!ext || !hasValidImageMagicBytes(file.buffer, file.mimetype)) {
      res.status(400).json({ error: 'Invalid image file content. Upload a valid JPEG, PNG, or WebP image.' });
      return;
    }

    const safeFilename = `${crypto.randomUUID()}${ext}`;
    if (isMongoEnabled()) {
      await saveMediaBlob(safeFilename, file.mimetype, file.buffer);
    } else {
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid file destination.' });
        return;
      }
      await fs.writeFile(targetPath, file.buffer);
    }

    const altText = typeof req.body?.alt === 'string' ? req.body.alt.trim().slice(0, 200) : '';
    const originalSafe = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 120);

    const asset = await mutateDb((db) => {
      const record: MediaAsset = {
        id: `med-${crypto.randomUUID()}`,
        filename: safeFilename,
        originalName: originalSafe || safeFilename,
        url: `/uploads/${safeFilename}`,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        alt: altText || originalSafe,
        source: 'uploaded',
        createdAt: new Date().toISOString(),
      };
      db.media.unshift(record);
      return record;
    });

    res.status(201).json(asset);
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/media/:id', async (req, res, next) => {
  try {
    const removed = await mutateDb((db) => {
      const idx = db.media.findIndex((m) => m.id === req.params.id);
      if (idx === -1) return null;
      const [item] = db.media.splice(idx, 1);
      return item;
    });

    if (!removed) {
      res.status(404).json({ error: 'Media item not found' });
      return;
    }

    if (removed.source === 'uploaded') {
      if (isMongoEnabled()) {
        await deleteMediaBlob(removed.filename).catch(() => {});
      }
      const resolved = path.resolve(UPLOADS_DIR, path.basename(removed.filename));
      if (resolved.startsWith(UPLOADS_DIR + path.sep)) {
        await fs.unlink(resolved).catch(() => {});
      }
    }

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// --- Website & SEO Settings ---

adminRouter.get('/settings', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.settings);
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/settings', async (req, res, next) => {
  try {
    const parsed = settingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings payload' });
      return;
    }
    const updated = await mutateDb((db) => {
      db.settings = {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      };
      return db.settings;
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});
