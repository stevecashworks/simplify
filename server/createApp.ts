import fs from 'node:fs';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { getMediaBlob, initDatabase, isMongoEnabled, isValidUploadFilename, readDb } from './db.ts';
import { adminRouter, UPLOADS_DIR } from './routes/adminRoutes.ts';
import { publicRouter } from './routes/publicRoutes.ts';

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createApiApp(): express.Express {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Upload directory may not be writable on read-only filesystems.
  }

  let dbInitPromise: Promise<void> | null = null;
  const ensureDbReady = () => {
    if (!dbInitPromise) {
      dbInitPromise = initDatabase().catch((err) => {
        dbInitPromise = null;
        throw err;
      });
    }
    return dbInitPromise;
  };

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: false, limit: '2mb' }));

  app.use(async (_req, _res, next) => {
    try {
      await ensureDbReady();
      next();
    } catch (err) {
      next(err);
    }
  });

  // Serve uploaded media assets safely with nosniff headers (MongoDB blob storage first, then local disk)
  app.get('/uploads/:filename', async (req, res, next) => {
    try {
      const filename = String(req.params.filename || '');
      if (!isValidUploadFilename(filename)) {
        next();
        return;
      }
      if (isMongoEnabled()) {
        const blob = await getMediaBlob(filename);
        if (blob) {
          res.setHeader('Content-Type', blob.mimeType);
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          res.send(blob.data);
          return;
        }
      }
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: true,
      maxAge: '7d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      },
    })
  );

  // Dynamic robots.txt and sitemap.xml
  app.get('/robots.txt', async (req, res, next) => {
    try {
      const db = await readDb();
      const base =
        db.settings.seo.canonicalBaseUrl ||
        process.env.APP_URL ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
        `${req.protocol}://${req.get('host')}`;
      const cleanBase = base.replace(/\/+$/, '');
      res
        .type('text/plain')
        .send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${cleanBase}/sitemap.xml\n`);
    } catch (err) {
      next(err);
    }
  });

  app.get('/sitemap.xml', async (req, res, next) => {
    try {
      const db = await readDb();
      const base =
        db.settings.seo.canonicalBaseUrl ||
        process.env.APP_URL ||
        (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
        `${req.protocol}://${req.get('host')}`;
      const cleanBase = base.replace(/\/+$/, '');
      const staticPaths = ['/', '/work', '/services', '/about', '/contact', '/privacy', '/terms'];
      const projectUrls = db.projects
        .filter((p) => p.status === 'published')
        .map((p) => ({
          loc: `${cleanBase}/work/${encodeURIComponent(p.slug)}`,
          lastmod: p.updatedAt.slice(0, 10),
        }));

      const entries = [
        ...staticPaths.map((p) => ({
          loc: `${cleanBase}${p}`,
          lastmod: db.settings.updatedAt.slice(0, 10),
        })),
        ...projectUrls,
      ];

      const body = entries
        .map(
          (e) =>
            `  <url>\n    <loc>${xmlEscape(e.loc)}</loc>\n    <lastmod>${xmlEscape(e.lastmod)}</lastmod>\n  </url>`
        )
        .join('\n');

      res
        .type('application/xml')
        .send(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`
        );
    } catch (err) {
      next(err);
    }
  });

  // REST API routes
  app.use('/api/public', publicRouter);
  app.use('/api/admin', adminRouter);

  // Unknown API route returns JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  return app;
}

export function attachErrorHandler(app: express.Express): void {
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'Image size must be 5MB or less.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof Error && err.message.includes('Only JPEG, PNG, and WebP')) {
      res.status(400).json({ error: err.message });
      return;
    }
    console.error('Server error:', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });
}
