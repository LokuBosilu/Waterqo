import { createRoot } from 'react-dom/client';
import '@fontsource/poppins/400.css'; import '@fontsource/poppins/500.css'; import '@fontsource/poppins/600.css'; import '@fontsource/satisfy/400.css';
import './style.css';
import { App, calm } from './App';
import { START } from '../shared/pool';
import type { World } from './world/world';

const load = document.getElementById('load')!, t0 = performance.now(), root = document.documentElement; let level = 0;
const fill = (k: number) => { level = Math.max(level, k); load.style.setProperty('--p', String(level)); };
/** The loading screen stays for three seconds at least, so the water has time to rise. */
const finish = async () => { fill(0.92); await new Promise((r) => setTimeout(r, Math.max(0, 2500 - (performance.now() - t0)))); fill(1.12); await new Promise((r) => setTimeout(r, 750)); root.classList.remove('loading'); root.classList.add('ready'); load.classList.add('gone'); setTimeout(() => load.remove(), 900); };
/** Read before the page starts writing its own position, so a refresh lands where the visitor was. */
const y = Number(sessionStorage.getItem('wq-y'));
const place = () => { if (location.hash.length > 1 && !y) document.getElementById(location.hash.slice(1))?.scrollIntoView(); else if (y) scrollTo(0, y); };

async function makeWorld(canvas: HTMLCanvasElement): Promise<World | null> {
  try {
    if (new URLSearchParams(location.search).has('no3d') || !document.createElement('canvas').getContext('webgl2')) throw new Error('No 3D on this device');
    fill(0.2); const { World } = await import('./world/world'); fill(0.35);
    const w = new World(canvas, { calm, small: innerWidth < 700 }); w.setDesign(START, true); w.resize(root.clientWidth, innerHeight); await Promise.race([w.ready, new Promise((r) => setTimeout(r, 9000))]); fill(0.55); await w.warm((k) => fill(0.55 + k * 0.35));
    canvas.addEventListener('webglcontextlost', () => root.classList.add('flat')); Object.assign(window, { __world: w }); return w;
  } catch (e) { console.info('Showing photos instead of 3D:', e instanceof Error ? e.message : e); return null; } finally { requestAnimationFrame(() => { place(); void finish(); }); }
}
history.scrollRestoration = 'manual';
createRoot(document.getElementById('root')!).render(<App makeWorld={makeWorld} />);
