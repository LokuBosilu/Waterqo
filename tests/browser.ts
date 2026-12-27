import { chromium, type Browser, type Page } from 'playwright';
import type { Server } from 'node:http';
import { app } from '../server/index.js';

export interface Site { url: string; browser: Browser; errors: string[]; open: (o?: { path?: string; w?: number; h?: number; touch?: boolean; calm?: boolean }) => Promise<Page>; close: () => Promise<void> }
/** Starts the real server on a free port and opens the built page in Chrome with the real graphics chip. */
export async function site(): Promise<Site> {
  const server: Server = await new Promise((ok) => { const s = app.listen(0, () => ok(s)); }), url = `http://localhost:${(server.address() as { port: number }).port}`;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), errors: string[] = [];
  return {
    url, browser, errors,
    async open({ path = '/', w = 1366, h = 768, touch = false, calm = false } = {}) {
      const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, reducedMotion: calm ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] }), p = await c.newPage();
      p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
      await p.goto(url + path); await p.waitForSelector('html.ready', { timeout: 45000 }); await p.waitForSelector('#load', { state: 'detached' }); return p;
    },
    async close() { await browser.close(); server.close(); },
  };
}
export const state = (p: Page) => p.evaluate(() => (window as unknown as { __world: { state(): Record<string, number> } }).__world.state());
export const goto = async (p: Page, id: string) => { await p.evaluate((i) => document.getElementById(i)!.scrollIntoView(), id); await p.waitForTimeout(500); };
