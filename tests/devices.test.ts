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
test('phone held sideways: every part fits the screen height', async () => {
  for (const [w, h] of [[844, 390], [568, 320]] as const) {
    const p = await s.open({ w, h, touch: true }), at = `${w}x${h}`, box = (q: string) => p.evaluate((x) => { const r = document.querySelector(x)!.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; }, q);
    expect(await wide(p), `${at} wide`).toBeLessThanOrEqual(0); expect((await box('.hero h1')).top, `${at} heading under the logo`).toBeGreaterThanOrEqual((await box('.logo')).bottom); expect((await box('.hero .go')).bottom).toBeLessThanOrEqual(h);
    await p.locator('.burger').tap(); expect((await box('.tel')).bottom, `${at} menu`).toBeLessThanOrEqual(h); await p.locator('.burger').tap();
    const cards = await p.evaluate(async () => { const o: number[] = []; for (const e of document.querySelectorAll<HTMLElement>('.step')) { scrollTo(0, e.offsetTop + e.offsetHeight / 2 - innerHeight / 2); await new Promise((r) => setTimeout(r, 80)); o.push(e.firstElementChild!.getBoundingClientRect().bottom); } return o; }); expect(Math.max(...cards), `${at} step cards`).toBeLessThanOrEqual(h);
    await goto(p, 'design'); await p.waitForTimeout(900); expect((await box('.sum .btn')).bottom, `${at} quote button`).toBeLessThanOrEqual(h); expect((await box('[data-t=w]')).right, `${at} width label`).toBeLessThanOrEqual((await box('.panel')).left);
    await p.locator('#dep').scrollIntoViewIfNeeded(); await p.locator('#dep').fill('7'); expect(await p.locator('[data-t=deep]').innerText()).toBe('7 ft deep'); await p.locator('.sum .btn').tap(); await p.waitForTimeout(500); await p.context().close();
  }
}, 90000);
test('phones and upright tablets: no building card covers the pool', async () => {
  for (const [w, h] of [[390, 844], [320, 568], [844, 390], [820, 1180]] as const) {
    const p = await s.open({ w, h, touch: true }), top = await p.evaluate(() => document.querySelector('header')!.getBoundingClientRect().bottom);
    for (let i = 0; i < 7; i++) {
      await p.evaluate((n) => { const e = document.querySelectorAll<HTMLElement>('.step')[n]!; scrollTo(0, e.offsetTop + e.offsetHeight / 2 - innerHeight / 2); }, i); await p.waitForTimeout(350);
      const { card, pool, on } = await p.evaluate((n) => { const e = document.querySelectorAll('.step-c')[n]!, r = e.getBoundingClientRect(); return { card: { top: r.top, right: r.right, bottom: r.bottom }, on: e.parentElement!.classList.contains('on'), pool: (window as unknown as { __world: { corners(): { x: number; y: number }[] } }).__world.corners() }; }, i), at = `${w}x${h} step ${i + 1}`;
      expect(on, at).toBe(true); expect(card.bottom, at).toBeLessThanOrEqual(h);
      for (const c of pool) { expect(c.x, at).toBeGreaterThanOrEqual(w > h ? card.right : 0); expect(c.x, at).toBeLessThanOrEqual(w); expect(c.y, at).toBeGreaterThanOrEqual(top); expect(c.y, at).toBeLessThanOrEqual(w > h ? h : card.top); }
    }
    await p.context().close();
  }
}, 90000);
test('no errors were logged along the way', () => expect(s.errors).toEqual([]));
