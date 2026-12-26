import type { IncomingMessage, ServerResponse } from 'node:http';
import { attachErrorHandler, createApiApp } from './createApp.ts';

const app = createApiApp();
attachErrorHandler(app);

export default function handler(
  req: IncomingMessage & { originalUrl?: string; url?: string },
  res: ServerResponse
) {
  if (
    req.url &&
    req.originalUrl &&
    (req.url === '/api/index.mjs' || req.url.startsWith('/api/index.mjs?')) &&
    /^\/(api|uploads|robots\.txt|sitemap\.xml)/.test(req.originalUrl)
  ) {
    req.url = req.originalUrl;
  }
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
