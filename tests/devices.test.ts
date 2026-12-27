import { afterAll, beforeAll, expect, test } from 'vitest';
import type { Page } from 'playwright';
import { goto, site, state, type Site } from './browser';
let s: Site; beforeAll(async () => { s = await site(); }, 60000); afterAll(() => s.close());
const wide = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('phone: nothing sticks out, the menu works, the pool can be designed', async () => {
  const p = await s.open({ w: 390, h: 844, touch: true }); expect(await wide(p)).toBeLessThanOrEqual(0); await p.locator('.burger').tap(); await p.locator('nav a', { hasText: 'Design yours' }).tap(); await p.waitForTimeout(1800); expect(await p.locator('.burger').getAttribute('aria-expanded')).toBe('false'); expect((await state(p)).free).toBeGreaterThan(0.9);
  await p.locator('.panel .kinds label', { hasText: 'Infinity' }).tap(); await p.waitForTimeout(500); expect(await p.locator('.sum').innerText()).toContain('infinity'); expect(await p.locator('.sum .btn').isVisible()).toBe(true);
  const small = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('button,.tabs button,summary,.kinds label,select,.f input')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 24 || r.width < 24); }).map((e) => e.outerHTML.slice(0, 90))); expect(small).toEqual([]);
}, 60000);
test('small phone and tablet: nothing sticks out', async () => { for (const [w, h] of [[320, 640], [820, 1180]] as const) { const p = await s.open({ path: '/?no3d', w, h, touch: true }); expect(await wide(p), `${w} wide`).toBeLessThanOrEqual(0); expect(await p.evaluate(() => [...document.querySelectorAll('footer a, footer p, footer span, footer button')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < 0; }).map((e) => e.textContent)), `footer at ${w}`).toEqual([]); await p.context().close(); } }, 60000);
test('no errors were logged along the way', () => expect(s.errors).toEqual([]));
