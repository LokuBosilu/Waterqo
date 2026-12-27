import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Page } from 'playwright';
import { goto, site, state, type Site } from './browser';
let s: Site; beforeAll(async () => { s = await site(); }, 60000); afterAll(() => s.close());
const axe = async (p: Page) => { await p.evaluate(readFileSync('node_modules/axe-core/axe.min.js', 'utf8')); return p.evaluate(async () => { const r = await (window as unknown as { axe: { run(o: object): Promise<{ violations: { id: string; nodes: { html: string; failureSummary: string }[] }[] }> } }).axe.run({ resultTypes: ['violations'] }); return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120) + ' ' + n.failureSummary.slice(0, 220)).join(' | ')}`); }); };

test('no 3D: photos carry the page and the designer still works', async () => { const p = await s.open({ path: '/?no3d' }); expect(await p.locator('html.flat').count()).toBe(1); await goto(p, 'design'); await p.locator('#wid').fill('20'); expect(await p.locator('.sum').innerText()).toContain('30 × 20 ft'); expect(await axe(p)).toEqual([]); }, 60000);
test('reduced motion: water stands still, choices apply at once', async () => { const p = await s.open({ calm: true }); await goto(p, 'design'); await p.locator('#len').fill('20'); await p.waitForTimeout(400); expect((await state(p)).hl).toBeCloseTo(3.048, 2); }, 60000);
test('accessibility: axe finds nothing wrong in the hero, form errors and photo window', async () => {
  const p = await s.open({ calm: true }); expect(await axe(p)).toEqual([]); await goto(p, 'contact'); await p.getByRole('button', { name: 'Write my message' }).click(); await p.locator('#e-name').waitFor(); expect(await axe(p)).toEqual([]); await goto(p, 'pools'); await p.locator('.card').nth(0).click(); await p.waitForTimeout(300); expect(await axe(p)).toEqual([]);
}, 60000);
test('no errors were logged along the way', () => expect(s.errors).toEqual([]));
