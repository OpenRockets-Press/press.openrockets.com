import fs from 'node:fs';
import path from 'node:path';
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split('\n').forEach(line => {
    const parts = line.split('=');
    const key = parts[0];
    if (key && parts.length > 1) {
      process.env[key.trim()] = parts.slice(1).join('=').trim();
    }
  });
}
import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { secureHeaders } from 'hono/secure-headers';
import { db } from './db';
import { users, publications } from './db/schema';
import { eq, and } from 'drizzle-orm';
import { pressArtifactRedirect, publicationIdFromSlug } from '../src/lib/publicationCanonical';
import { s3Client, uploadToStorage, BUCKET_NAME } from './storage/s3';

export const app = new Hono();

import { publicationsRouter } from './routes/publications';
import { usersRouter } from './routes/users';
import { casesRouter } from './routes/cases';
import { dashboardsRouter } from './routes/dashboards';
import { storageRouter } from './routes/storage';
import { auditRouter } from './routes/audit';
import { cronRouter } from './routes/cron';
import { ogRouter } from './routes/og';
import { createAuthRouter } from './auth/accounts';
import { ensurePressUser } from './auth/press-user';
import { frameDocument, nativeUnit } from '../src/lib/pressCommercialAds';

// Middleware
// The callback query contains an Accounts credential; never log it.
app.use('*', (c,next) => c.req.path.startsWith('/api/auth/') ? next() : logger()(c,next));
app.use('*', secureHeaders({
  crossOriginResourcePolicy: 'cross-origin',
}));

app.use('*', cors({
  origin: (origin) => origin || '*',
  credentials: false,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  exposeHeaders: ['Content-Length', 'X-Kuma-Revision'],
  maxAge: 86400, // 24 hours preflight cache
}));

// Content-Type Validation Middleware (Phase 28)
app.use('/api/*', async (c, next) => {
  const method = c.req.method;
  if (['POST', 'PUT', 'PATCH'].includes(method)) {
    const contentType = c.req.header('content-type');
    if (!contentType || !contentType.toLowerCase().includes('application/json')) {
      return c.json({ 
        success: false, 
        error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json' } 
      }, 415);
    }
  }
  await next();
});

// Simple In-Memory Rate Limiter (Phase 30)
const rateLimitMap = new Map<string, { count: number, resetTime: number }>();

// Cleanup stale rate limit records every minute to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitMap.entries()) {
    if (now > record.resetTime) {
      rateLimitMap.delete(ip);
    }
  }
}, 60 * 1000);

app.use('/api/*', async (c, next) => {
  const ip = c.req.header('x-forwarded-for') || c.req.header('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 200; // 200 requests per minute

  if (ip !== 'unknown') {
    let record = rateLimitMap.get(ip);
    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + windowMs };
    } else {
      record.count++;
    }
    rateLimitMap.set(ip, record);

    c.header('X-RateLimit-Limit', maxRequests.toString());
    c.header('X-RateLimit-Remaining', Math.max(0, maxRequests - record.count).toString());

    if (record.count > maxRequests) {
      return c.json({ 
        success: false, 
        error: { code: 'TOO_MANY_REQUESTS', message: 'Rate limit exceeded. Please try again later.' } 
      }, 429);
    }
  }
  
  await next();
});

app.route('/api/publications', publicationsRouter);
app.route('/api/users', usersRouter);
app.route('/api/auth', createAuthRouter(ensurePressUser));
app.route('/api/cases', casesRouter);
app.route('/api/dashboards', dashboardsRouter);
app.route('/api/storage', storageRouter);
app.route('/api/audit-logs', auditRouter);
app.route('/api/cron', cronRouter);
app.route('/api/og', ogRouter);

// Serve the original publisher native tag as parser-loaded HTML.
app.get('/ad-frames/native', c => {
  const token = c.req.query('token') || '';
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(token)) return c.text('Invalid ad frame',400);
  c.header('Cache-Control','private, no-store');
  c.header('Content-Security-Policy',"sandbox allow-scripts allow-popups; frame-ancestors 'self'");
  c.header('Referrer-Policy','origin');
  return c.html(frameDocument(nativeUnit,token));
});

// Basic Health Check
app.get('/api/health', (c) => {
  return c.json({ status: 'ok', message: 'Open Rockets Press API is running' });
});

import { execSync } from 'child_process';
app.get('/api/debug', (c) => {
  try {
    const lsDist = execSync('ls -la dist').toString();
    const lsAssets = execSync('ls -la dist/assets').toString();
    const cwd = process.cwd();
    return c.json({ cwd, lsDist, lsAssets });
  } catch (e: any) {
    return c.json({ error: e.message, cwd: process.cwd() });
  }
});

// Global Error Handling Middleware (Phase 26)
app.onError((err, c) => {
  console.error(`[Global Error] ${c.req.method} ${c.req.path}`, err.name);
  
  const isDev = process.env.NODE_ENV === 'development';
  const statusCode = err instanceof Error && (err as any).status ? (err as any).status : 500;

  return c.json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: isDev ? err.message : 'An unexpected internal server error occurred.',
      ...(isDev && { stack: err.stack }),
    }
  }, statusCode);
});

// Direct Press artifact URLs have one publisher-specific canonical destination.
app.get('/artifacts/:titleSlug', async (c,next) => {
  const hostname=new URL(c.req.url).hostname;
  const id=publicationIdFromSlug(c.req.param('titleSlug'));
  if(hostname==='press.openrockets.com'&&id) {
    try {
      const [publication]=await db.select({publisherId:publications.publisherId,shortId:publications.shortId,status:publications.status})
        .from(publications).where(and(eq(publications.pubId,id),eq(publications.status,'published'))).limit(1);
      const target=pressArtifactRedirect(hostname,publication);
      if(target){c.header('Cache-Control','no-store'); return c.redirect(target,308);}
    } catch(error){console.error('Canonical artifact lookup failed', error);}
  }
  await next();
});

// Serve static assets from dist in production
app.use('/*', serveStatic({ root: './dist' }));

// Global Not Found Middleware for APIs
app.notFound((c) => {
  if (c.req.path.startsWith('/api')) {
    return c.json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `The requested endpoint ${c.req.method} ${c.req.url} was not found.`,
      }
    }, 404);
  }
  return c.text('Not Found', 404);
});

// Serve Frontend Assets Custom Handler
import { getMimeType } from 'hono/utils/mime';

app.use('/assets/*', async (c, next) => {
  try {
    const filePath = path.join(process.cwd(), 'dist', c.req.path);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const mimeType = getMimeType(filePath) || 'application/octet-stream';
      
      const file = fs.readFileSync(filePath);
      return c.body(file, 200, {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=31536000, immutable'
      });
    }
  } catch (e) {
    console.error("Asset serving error:", e);
  }
  return c.text('Not Found', 404);
});

app.use('/*', async (c, next) => {
  try {
    const filePath = path.join(process.cwd(), 'dist', c.req.path);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const mimeType = getMimeType(filePath) || 'application/octet-stream';
      
      const file = fs.readFileSync(filePath);
      return c.body(file, 200, { 'Content-Type': mimeType });
    }
  } catch (e) {
    // Ignore and pass to fallback
  }
  await next();
});

// Client-side Routing Fallback (React Router)
// For shortId routes (7 char alphanumeric), inject dynamic OG meta tags
// so that link-preview bots (WhatsApp, Twitter, Discord, etc.) see the
// paper title and publisher instead of the generic "OpenRockets Press".
app.get('*', async (c) => {
  if (c.req.path.startsWith('/api') || c.req.path.startsWith('/assets')) {
    return c.json({ success: false, error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
  }
  try {
    const indexPath = path.resolve('./dist/index.html');
    let html = fs.readFileSync(indexPath, 'utf-8');

    // Detect /<shortId> routes – exactly 7 alphanumeric characters
    const shortIdMatch = c.req.path.match(/^\/([a-zA-Z0-9]{7})$/);
    if (shortIdMatch) {
      const shortId = shortIdMatch[1];
      try {
        const [pub] = await db
          .select({
            title: publications.title,
            subtitle: publications.subtitle,
            abstract: publications.abstract,
            coverStorageKey: publications.coverStorageKey,
            publisherId: publications.publisherId,
            authorName: users.displayName,
          })
          .from(publications)
          .leftJoin(users, eq(publications.authorId, users.id))
          .where(eq(publications.shortId, shortId))
          .limit(1);

        if (pub) {
          // HTML-escape helper – prevents broken meta tags when titles
          // contain special characters like quotes, ampersands, or angle brackets
          const esc = (s: string) => s
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

          // Resolve publisher info — try both public/ and dist/ paths
          // because on production (GitHub Actions build) only dist/ exists
          let publisherName = 'OpenRockets Press';
          let publisherDomain = 'press.openrockets.com';
          let publisherLogo = 'https://press.openrockets.com/brand/welcomepage2.png';
          const pubJsonPaths = [
            path.join(process.cwd(), 'public/config/publishers.json'),
            path.join(process.cwd(), 'dist/config/publishers.json'),
          ];
          for (const pubJsonPath of pubJsonPaths) {
            try {
              if (fs.existsSync(pubJsonPath)) {
                const pubData = JSON.parse(fs.readFileSync(pubJsonPath, 'utf8'));
                const pubInfo = pubData.publishers.find((p: any) => p.id === pub.publisherId);
                if (pubInfo) {
                  publisherName = pubInfo.name;
                  publisherDomain = pubInfo.domain;
                  publisherLogo = pubInfo.logoUrl.startsWith('/')
                    ? `https://press.openrockets.com${pubInfo.logoUrl}`
                    : pubInfo.logoUrl;
                }
                break;
              }
            } catch (_) { continue; }
          }

          const ogTitle = esc(`${pub.title} – ${publisherName}`);
          // Strip HTML tags from abstract for og:description
          const rawDesc = (pub.subtitle || pub.abstract || '').replace(/<[^>]*>/g, '').slice(0, 200);
          const ogDescription = esc(rawDesc || `Published on ${publisherName}`);
          const ogUrl = `https://${publisherDomain}/${shortId}`;

          // Use cover image if the artifact has one, otherwise the publisher logo
          const ogImage = pub.coverStorageKey
            ? (pub.coverStorageKey.startsWith('http') ? pub.coverStorageKey : `https://press.openrockets.com/api/storage/fetch/${pub.coverStorageKey}`)
            : publisherLogo;

          const metaTags = `
    <title>${ogTitle}</title>
    <meta name="description" content="${ogDescription}" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${ogDescription}" />
    <meta property="og:url" content="${ogUrl}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${esc(publisherName)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${ogDescription}" />
    <meta name="twitter:image" content="${ogImage}" />`;

          // Remove ALL existing conflicting meta tags before injecting ours
          html = html
            .replace(/<title>[^<]*<\/title>/, '')
            .replace(/<meta\s+name="description"[^>]*\/?>/i, '')
            .replace(/<meta\s+property="og:site_name"[^>]*\/?>/i, '')
            .replace('</head>', `${metaTags}\n  </head>`);
        }
      } catch (lookupErr) {
        console.error('[OG Injection] DB lookup failed:', lookupErr);
      }
    }

    // Avoid stale entry documents on publisher mirrors.
    c.header('Cache-Control', 'no-store');
    return c.html(html);
  } catch (e) {
    return c.text('Frontend build not found. Please run npm run build.', 500);
  }
});

const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;

console.log(`🚀 Starting Open Rockets Press API on port ${port}...`);

serve({
  fetch: app.fetch,
  port
});
