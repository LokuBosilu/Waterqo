import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import projects from '../shared/projects.json' with { type: 'json' };
import { buildEnquiry } from '../shared/enquiry.ts';
import { cleanDesign, describe, litres, similar } from '../shared/pool.ts';

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
export const app = express();
app.disable('x-powered-by');
app.use(compression());
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
  });
  next();
});
app.use('/api', express.json({ limit: '20kb' }), (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
app.get('/api/projects', (_req, res) => res.json(projects));
/** Any design as a link: the written spec, the water it holds, and the closest pools already built. */
app.get('/api/design', (req, res) => { const d = cleanDesign(req.query); res.json({ design: d, spec: describe(d), litres: litres(d), similar: similar(d, projects).map((p) => p.id) }); });
/** Nothing is stored or sent from here. The enquiry is checked and handed back as a ready WhatsApp message and email. */
app.post('/api/enquiry', (req, res) => { const r = buildEnquiry(req.body); res.status(r.ok ? 200 : 400).json(r); });
app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
for (const d of ['img', 'tex', 'logo']) app.use(`/${d}`, express.static(path.join(dist, d), { maxAge: '30d' }));
app.use(express.static(dist, { maxAge: '1d', setHeaders: (res, f) => { if (f.endsWith('.html')) res.set('Cache-Control', 'no-cache'); } }));
app.use((_req, res) => res.status(404).type('text').send('That page does not exist. The Waterqo site is at /'));
app.use((err, _req, res, _next) => { const s = err.status ?? 500; if (s >= 500) console.error(err); res.status(s).json({ error: s < 500 ? 'That request could not be read.' : 'Something failed on the server. Please message Waterqo on WhatsApp.' }); });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4210;
  app.listen(port, () => console.log(`Waterqo is running at http://localhost:${port}`)).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Close the other window, or set PORT to another number.` : e); process.exit(1); });
}
