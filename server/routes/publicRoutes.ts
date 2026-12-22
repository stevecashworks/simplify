import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { mutateDb, readDb } from '../db.ts';
import { enquiryInputSchema } from '../validation.ts';

export const publicRouter = Router();

const enquiryRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many enquiries submitted recently. Please wait a few minutes and try again.' },
});

publicRouter.get('/settings', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.settings);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/homepage', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.homepage);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/projects', async (req, res, next) => {
  try {
    const db = await readDb();
    const featuredOnly = req.query.featured === 'true';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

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

    res.json(items);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/projects/:slug', async (req, res, next) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const db = await readDb();
    const project = db.projects.find((p) => p.slug.toLowerCase() === slug && p.status === 'published');
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const related = db.projects
      .filter((p) => p.status === 'published' && p.id !== project.id)
      .sort((a, b) => a.order - b.order)
      .slice(0, 3);

    res.json({ project, related });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/services', async (_req, res, next) => {
  try {
    const db = await readDb();
    const services = db.services
      .filter((s) => s.published)
      .sort((a, b) => a.order - b.order);
    res.json(services);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/about', async (_req, res, next) => {
  try {
    const db = await readDb();
    res.json(db.about);
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/process', async (_req, res, next) => {
  try {
    const db = await readDb();
    const steps = db.processSteps
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((step, index) => ({ ...step, stepNumber: index + 1 }));
    res.json(steps);
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/enquiries', enquiryRateLimiter, async (req, res, next) => {
  try {
    const parsed = enquiryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please review the form fields and try again.',
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    // Silent honeypot rejection for automated spam bots
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      res.status(201).json({
        ok: true,
        message: 'Thank you. Your enquiry has been recorded.',
      });
      return;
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

    res.status(201).json({
      ok: true,
      id: entry.id,
      message: 'Your enquiry has been saved for review by Simplify.dev.',
    });
  } catch (err) {
    next(err);
  }
});
