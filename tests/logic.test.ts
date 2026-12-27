import { existsSync } from 'node:fs';
import { describe as group, expect, test } from 'vitest';
import raw from '../shared/projects.json';
import { cleanDesign, describe, fromProject, LIMITS, litres, similar, START, toQuery, type Project } from '../shared/pool';
import { buildEnquiry } from '../shared/enquiry';
import { EQUIPMENT, STEPS } from '../src/content';
const all = raw as unknown as Project[];

group('pool sums', () => {
  test('30 x 15 ft, 3.5 to 5 ft deep holds about 54,000 litres', () => expect(litres(START)).toBe(54000));
  test('a link brings back exactly the same design', () => { const d = cleanDesign({ kind: 'infinity', l: 42, w: 17, deep: 6, tile: 'sukabumi', jacuzzi: true, stars: true, light: 'rgb' }); expect(cleanDesign(Object.fromEntries(new URLSearchParams(toQuery(d))))).toEqual(d); });
  test.each([[null], [{}], [{ l: 'abc', w: -5, deep: 1e9 }], [{ kind: '__proto__', tile: 'constructor', light: 4 }], [{ l: 5, w: 30 }], [{ l: Infinity, w: NaN }]])('bad values never break the pool: %j', (x) => { const d = cleanDesign(x as never); expect(d.l).toBeGreaterThanOrEqual(LIMITS.l[0]); expect(d.l).toBeLessThanOrEqual(LIMITS.l[1]); expect(d.w).toBeGreaterThanOrEqual(LIMITS.w[0]); expect(d.w).toBeLessThanOrEqual(d.l); expect(d.deep).toBeLessThanOrEqual(LIMITS.deep[1]); expect(describe(d).join()).not.toMatch(/undefined|NaN/); });
});
group('finished pools', () => {
  test('there are 56, each with its own id', () => { expect(all).toHaveLength(56); expect(new Set(all.map((p) => p.id)).size).toBe(56); });
  test('every photo is on disk, large and small', () => { const lost = all.flatMap((p) => p.photos.flatMap((f) => [`public/img/p/${f.id}.webp`, `public/img/p/${f.id}-s.webp`])).filter((f) => !existsSync(f)); expect(lost).toEqual([]); expect(all.every((p) => p.photos.length > 0)).toBe(true); });
  test('every pool can start a design', () => { for (const p of all) { const d = fromProject(p); expect(d.kind).toBe(p.kind); if (p.l) expect([d.l, d.w]).toEqual([p.l, p.w].map((n, i) => Math.min(LIMITS[i ? 'w' : 'l'][1], Math.max(LIMITS[i ? 'w' : 'l'][0], n)))); } });
  test('the closest pools really are close', () => { const [a] = similar({ ...START, l: 30, w: 15 }, all); expect(Math.abs(a!.l - 30) + Math.abs(a!.w - 15)).toBeLessThanOrEqual(3); });
  test('step and equipment photos are on disk', () => { const lost = [...STEPS.filter((s) => s.img).map((s) => `public/img/s/${s.img}.webp`), ...EQUIPMENT.filter((e) => e.id !== 'hose').map((e) => `public/img/s/eq-${e.id}.webp`), 'public/img/share.jpg'].filter((f) => !existsSync(f)); expect(lost).toEqual([]); });
});
group('enquiry', () => {
  const good = { name: 'Test Buyer', phone: '071 234 5678', topic: 'pool', design: START, items: [] };
  test('writes a message with the full design', () => { const r = buildEnquiry(good); expect(r.ok).toBe(true); if (r.ok) { expect(r.text).toContain('Size: 30 × 15 ft (9.1 × 4.6 m)'); const u = new URL(r.whatsapp); expect(u.origin + u.pathname).toBe('https://wa.me/94711168155'); expect(u.searchParams.get('text')).toBe(r.text); } });
  test('says what is missing', () => { const r = buildEnquiry({}); expect(r.ok).toBe(false); if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['name', 'phone', 'topic']); });
  test.each(['12345', 'call me', '', '+94'])('refuses the phone number "%s"', (phone) => expect(buildEnquiry({ ...good, phone }).ok).toBe(false));
  test.each(['0711168155', '+94 71 116 8155', '(071) 116-8155'])('accepts the phone number "%s"', (phone) => expect(buildEnquiry({ ...good, phone }).ok).toBe(true));
  test('a line break in the name cannot add lines to the message', () => { const r = buildEnquiry({ ...good, name: 'A B\nPhone: 000' }); expect(r.ok && r.text.split('\n').filter((l) => l.startsWith('Phone:')).length).toBe(1); });
  test('equipment needs an item or a note', () => { expect(buildEnquiry({ ...good, topic: 'equipment' }).ok).toBe(false); expect(buildEnquiry({ ...good, topic: 'equipment', items: ['Pump'] }).ok).toBe(true); });
});
