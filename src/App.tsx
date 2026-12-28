import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanDesign, fromProject, KINDS, START, toQuery, type Design, type Project } from '../shared/pool';
import type { Topic } from '../shared/enquiry';
import { PHONE, STEPS } from './content';
import { Designer } from './ui/Designer';
import { Pools, ProjectDialog } from './ui/Pools';
import { Equipment, Faq, Reviews, Services } from './ui/Services';
import { Contact } from './ui/Contact';
import type { World } from './world/world';

const NAV = [['build', 'How it is built'], ['design', 'Design yours'], ['pools', 'Finished pools'], ['services', 'Services'], ['equipment', 'Equipment'], ['contact', 'Contact']] as const;
const first = () => { const q = new URLSearchParams(location.search); return q.has('l') ? cleanDesign(Object.fromEntries(q)) : START; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const to = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });

/** Phones, and tablets held upright: the same sizes as in style.css */
const SIDEWAYS = '(max-height:500px) and (min-aspect-ratio:11/10)', SMALL = '(max-width:760px),(max-aspect-ratio:11/10),' + SIDEWAYS;

export function App({ makeWorld }: { makeWorld: (c: HTMLCanvasElement) => Promise<World | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null), tags = useRef<HTMLDivElement>(null), touched = useRef(false);
  const [world, setWorld] = useState<World | null>(null), [flat, setFlat] = useState(false), [d, setD] = useState<Design>(first), [evening, setEvening] = useState(false), [open, setOpen] = useState<Project | null>(null);
  const [topic, setTopic] = useState<Topic | ''>(''), [useDesign, setUseDesign] = useState(true), [items, setItems] = useState<string[]>([]), [solid, setSolid] = useState(false), [menu, setMenu] = useState(false), [here, setHere] = useState(''), [hint, setHint] = useState(true);
  const design = useRef(d); design.current = d;
  const set = useCallback((p: Partial<Design>) => setD((x) => { const n = cleanDesign({ ...x, ...p }); return n; }), []);

  useEffect(() => { let dead = false; makeWorld(canvas.current!).then((w) => { if (dead) return; setWorld(w); setFlat(!w); document.documentElement.classList.toggle('flat', !w); }); return () => { dead = true; }; }, [makeWorld]);
  // the opening scene and the build always show the same pool; the designer shows the buyer's
  const mine = useRef(false);
  useEffect(() => { if (!world) return; if (mine.current) world.setDesign(d); if (d !== START || location.search) history.replaceState(null, '', `?${toQuery(d)}${location.hash}`); }, [d, world]);
  useEffect(() => { world?.setEvening(evening); }, [evening, world]);

  // scroll drives the building work
  useEffect(() => {
    const steps = [...document.querySelectorAll<HTMLElement>('.step')], hero = document.getElementById('top')!, sec = document.getElementById('design')!, pools = document.getElementById('pools')!, foot = document.getElementById('end')!; let ticking = 0, small = false;
    const run = () => {
      ticking = 0; const y = scrollY, h = innerHeight, marks = [0, ...steps.map((s) => s.offsetTop + s.offsetHeight / 2 - h / 2), sec.offsetTop]; let i = 0; while (i < marks.length - 2 && y > marks[i + 1]!) i++;
      const end = y + h > foot.offsetTop; // the page closes on the finished pool, in the evening
      const t = Math.min(8, i + Math.max(0, (y - marks[i]!) / (marks[i + 1]! - marks[i]!))); const want = t > 7.12; if (world) { if (want !== mine.current) { mine.current = want; world.setDesign(want ? design.current : START); } world.setTimeline(end ? 7 : t, end); world.play((end || y < pools.offsetTop) && !document.hidden); }
      steps.forEach((s, k) => s.classList.toggle('on', Math.abs(t - (k + 1)) < 0.5 && !(small && t > 7.22))); setSolid(y > hero.offsetHeight * 0.75); const ids = NAV.map((n) => n[0]).filter((n) => document.getElementById(n)!.offsetTop <= y + h * 0.4); setHere(y < hero.offsetHeight * 0.6 ? '' : (ids.at(-1) ?? '')); sessionStorage.setItem('wq-y', String(Math.round(y)));
    };
    const on = () => { if (!ticking) ticking = requestAnimationFrame(run); }, size = () => {
      const w = document.documentElement.clientWidth, h = innerHeight; world?.resize(w, h); small = matchMedia(SMALL).matches;
      // on phones and upright tablets the cards stay in one place, and the pool is framed in what is left of the screen
      if (!small) world?.setRoom(null); else { const top = document.querySelector('header')!.offsetHeight, c = steps.map((s) => s.firstElementChild!.getBoundingClientRect()), beside = matchMedia(SIDEWAYS).matches; world?.setRoom(beside ? { l: Math.max(...c.map((r) => r.right)) / w, t: top / h, r: 1, b: 1 } : { l: 0, t: top / h, r: 1, b: Math.min(...c.map((r) => r.top)) / h }); }
      on();
    };
    size(); document.fonts.ready.then(size); addEventListener('scroll', on, { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', on); return () => { cancelAnimationFrame(ticking); removeEventListener('scroll', on); removeEventListener('resize', size); document.removeEventListener('visibilitychange', on); };
  }, [world]);
  // hands in the water
  useEffect(() => {
    if (!world) return; const at = (e: PointerEvent, press: boolean) => { if ((e.target as Element).closest?.('.panel,.step-c,header,dialog,.sheet,button,a')) return; const wet = world.pointer((e.clientX / document.documentElement.clientWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, press); if (wet && !touched.current) { touched.current = true; setTimeout(() => setHint(false), 1600); } }; const mv = (e: PointerEvent) => at(e, false), dn = (e: PointerEvent) => at(e, true);
    addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerdown', dn, { passive: true });
    world.onTags = (l) => { const box = tags.current; if (!box) return; for (const t of l) { const el = box.querySelector<HTMLElement>(`[data-t=${t.id}]`)!; el.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px) translate(-50%,-50%)`; el.style.opacity = t.on ? '1' : '0'; } };
    return () => { removeEventListener('pointermove', mv); removeEventListener('pointerdown', dn); world.onTags = undefined; };
  }, [world]);

  const ask = (t: Topic) => { setTopic(t); to('contact'); setTimeout(() => document.getElementById('f-name')?.focus({ preventScroll: true }), calm ? 0 : 900); };
  const nav = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setMenu(false); to(id); history.replaceState(null, '', `${location.search}#${id}`); };
  return <>
    <a className="skip" href="#pools">Skip to finished pools</a>
    <canvas ref={canvas} className="world" aria-hidden="true" />
    <header className={`${solid ? 'solid' : ''} ${menu ? 'open' : ''}`}>
      <a href="#top" className="logo" onClick={nav('top')} aria-label="Waterqo, back to the top"><img src="/logo/waterqo-white.svg" alt="" className="w" /><img src="/logo/waterqo.svg" alt="" className="b" /></a>
      <button type="button" className="burger" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>{menu ? 'Close' : 'Menu'}</button>
      <nav id="nav" aria-label="Main">{NAV.map(([id, n]) => <a key={id} href={`#${id}`} onClick={nav(id)} aria-current={here === id ? 'true' : undefined}>{n}</a>)}<a className="tel" href="tel:+94711168155">071 116 8155</a></nav>
    </header>
    <main>
      <section id="top" className="hero" aria-labelledby="h1">
        <div className="hero-t"><h1 id="h1">See your pool before anyone digs</h1><p>Waterqo designs and builds swimming pools across Sri Lanka. Watch one being built as you scroll, or go straight to your own.</p><div className="go"><button type="button" className="btn" onClick={() => to('design')}>Design your pool</button><button type="button" className="btn glass" onClick={() => to('pools')}>See finished pools</button></div></div>
        {world && <p className={`touch ${hint ? '' : 'off'}`} aria-hidden="true">Go on, touch the water</p>}
      </section>
      <section id="build" className="build" aria-labelledby="build-h"><h2 id="build-h" className="sr">How a Waterqo pool is built</h2><ol>{STEPS.map((s, i) => <li key={s.t} className="step"><div className={`step-c ${s.img ? '' : 'noimg'}`}>{s.img && <figure><img src={`/img/s/${s.img}.webp`} alt={s.alt} loading={i < 2 ? 'eager' : 'lazy'} /></figure>}<div><h3><span>{i + 1}</span>{s.t}</h3><p>{s.p}</p></div></div></li>)}</ol></section>
      <Designer d={d} set={set} world={world} evening={evening} setEvening={setEvening} onOpen={setOpen} onQuote={() => { setUseDesign(true); ask('pool'); }} tags={tags} flat={flat} />
      <Pools onOpen={setOpen} />
      <Services ask={ask} />
      <Equipment items={items} toggle={(id) => setItems(items.includes(id) ? items.filter((x) => x !== id) : [...items, id])} ask={() => ask('equipment')} />
      <Reviews />
      <Faq />
      <Contact topic={topic} setTopic={setTopic} design={d} useDesign={useDesign} setUseDesign={setUseDesign} items={items} setItems={setItems} />
    </main>
    <footer id="end">
      <div className="end-t wrap"><p lang="es" className="tagline">Compañero en el agua</p>
        <p>{d === START ? 'Your companion in the water. This one could be yours.' : `Your ${d.l} × ${d.w} ft ${KINDS[d.kind].name.toLowerCase()} pool, on its first evening.`}</p>
        <button type="button" className="btn" onClick={() => to('design')}>{d === START ? 'Design your pool' : 'Change my pool'}</button></div>
      <div className="end-b"><div className="wrap">
        <ul className="end-nav" aria-label="Sections">{NAV.map(([id, n]) => <li key={id}><a href={`#${id}`} onClick={nav(id)}>{n}</a></li>)}</ul>
        <address><a href="tel:+94711168155">{PHONE}</a><a href="mailto:info@waterqoswimmingpools.com">info@waterqoswimmingpools.com</a><span>No. 831/A, 1/1, Kotte Road, Ethul Kotte</span></address>
        <p className="end-s"><a href="https://www.facebook.com/Waterqoswimmingpools/" target="_blank" rel="noreferrer">Facebook</a><a href="https://www.instagram.com/waterqo_swimming_pools/" target="_blank" rel="noreferrer">Instagram</a></p>
        <p className="end-c">© 2026 Waterqo Swimming Pools (Pvt) Ltd</p></div></div>
    </footer>
    <ProjectDialog p={open} onClose={() => setOpen(null)} onUse={(p) => { setD(fromProject(p)); setOpen(null); setTimeout(() => to('design'), 60); }} />
  </>;
}
