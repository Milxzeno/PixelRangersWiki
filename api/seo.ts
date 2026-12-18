// Vercel Serverless Function — /sitemap.xml and /robots.txt (rewritten by vercel.json).
// The site origin is detected automatically from the request host (or APP_URL if set).

interface Req {
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, string | string[] | undefined>;
}
interface Res {
  status(code: number): Res;
  send(body: unknown): void;
  setHeader(name: string, value: string): void;
}

const PAGES = [
  { query: '', changefreq: 'daily', priority: '1.0' },
  { query: '?tab=units', changefreq: 'daily', priority: '0.9' },
  { query: '?tab=gear', changefreq: 'daily', priority: '0.9' },
  { query: '?tab=items', changefreq: 'weekly', priority: '0.8' },
  { query: '?tab=tierlist', changefreq: 'daily', priority: '0.9' },
  { query: '?tab=codes', changefreq: 'daily', priority: '0.8' },
  { query: '?tab=evolution', changefreq: 'daily', priority: '0.9' },
];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function origin(req: Req): string {
  const env = process.env.APP_URL?.trim();
  if (env) return env.replace(/\/+$/, '');
  const proto = first(req.headers['x-forwarded-proto']).split(',')[0].trim() || 'https';
  const host = first(req.headers['x-forwarded-host']).split(',')[0].trim() || first(req.headers.host);
  return `${proto}://${host}`;
}

export default function handler(req: Req, res: Res) {
  const base = origin(req);
  res.setHeader('Cache-Control', 'public, s-maxage=3600, max-age=3600');

  if (first(req.query.file) === 'robots') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n`);
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const urls = PAGES.map(
    (p) =>
      `  <url>\n    <loc>${esc(`${base}/${p.query}`)}</loc>\n    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
  ).join('\n');

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
  );
}
