import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { initDatabase, readDb } from './server/db.ts';
import { adminRouter, UPLOADS_DIR } from './server/routes/adminRoutes.ts';
import { publicRouter } from './server/routes/publicRoutes.ts';

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  await initDatabase();
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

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

  // Serve uploaded media assets safely with nosniff headers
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
  app.get('/robots.txt', async (req, res) => {
    const db = await readDb();
    const base =
      db.settings.seo.canonicalBaseUrl ||
      process.env.APP_URL ||
      `${req.protocol}://${req.get('host')}`;
    const cleanBase = base.replace(/\/+$/, '');
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${cleanBase}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', async (req, res) => {
    const db = await readDb();
    const base =
      db.settings.seo.canonicalBaseUrl ||
      process.env.APP_URL ||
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
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`);
  });

  // REST API routes
  app.use('/api/public', publicRouter);
  app.use('/api/admin', adminRouter);

  // Unknown API route returns JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Central error handler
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

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Simplify.dev server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Simplify.dev server:', err);
  process.exit(1);
});
