import { useRef, useState } from 'react';
import { KINDS, LIGHTS, LIMITS, TILES, describe, litres, metres, shallow, similar, type Design, type Kind, type Light, type Project, type Tile } from '../../shared/pool';
import { PROJECTS } from '../content';
import type { World } from '../world/world';

type Tab = 'shape' | 'tile' | 'extras';
const TABS: [Tab, string][] = [['shape', 'Shape and size'], ['tile', 'Tile'], ['extras', 'Extras']];
export interface DesignerProps { d: Design; set: (p: Partial<Design>) => void; world: World | null; evening: boolean; setEvening: (b: boolean) => void; onOpen: (p: Project) => void; onQuote: () => void; tags: React.RefObject<HTMLDivElement | null>; flat: boolean }

function Range({ id, label, unit, value, min, max, on }: { id: string; label: string; unit: string; value: number; min: number; max: number; on: (n: number) => void }) {
  return <div className="range"><label htmlFor={id}>{label}</label><output htmlFor={id}>{value} ft <small>{unit}</small></output><input id={id} type="range" min={min} max={max} value={value} style={{ '--f': (value - min) / (max - min) } as React.CSSProperties} aria-valuetext={`${value} feet`} onChange={(e) => on(+e.target.value)} /></div>;
}
export function Designer({ d, set, world, evening, setEvening, onOpen, onQuote, tags, flat }: DesignerProps) {
  const [tab, setTab] = useState<Tab>('shape'), [copied, setCopied] = useState(''), from = useRef<{ x: number; y: number; id: number } | null>(null), near = similar(d, PROJECTS);
  const size = (k: 'l' | 'w', n: number) => { const o = k === 'l' ? { l: Math.max(n, d.w) } : { w: Math.min(n, d.l) }; set(o); };
  const move = (e: React.PointerEvent) => { const f = from.current; if (!f || f.id !== e.pointerId || !world) return; world.drag((e.clientX - f.x) / innerWidth, (e.clientY - f.y) / innerHeight); f.x = e.clientX; f.y = e.clientY; };
  const key = (e: React.KeyboardEvent) => { const k = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k && world) { e.preventDefault(); world.drag(k[0]!, k[1]!); } };
  const copy = async () => { try { await navigator.clipboard.writeText(location.href.split('#')[0] + '#design'); setCopied('Link copied'); } catch { setCopied('Copy the address from your browser instead'); } setTimeout(() => setCopied(''), 3500); };
  const tabKey = (e: React.KeyboardEvent) => { const i = TABS.findIndex(([k]) => k === tab), n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i + 2 : -1; if (n >= 0) { const t = TABS[n % 3]![0]; setTab(t); document.getElementById('tab-' + t)?.focus(); } };
  return (
    <section id="design" className="design" aria-labelledby="design-h">
      <div className="stage" role={flat ? undefined : 'img'} tabIndex={flat ? -1 : 0} aria-label={flat ? undefined : `3D view of your pool: ${describe(d).join(', ')}. Use the arrow keys to look around.`} onKeyDown={key}
        onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={move} onPointerUp={() => (from.current = null)} onPointerCancel={() => (from.current = null)}>
        <div className="tags" ref={tags} aria-hidden="true"><b data-t="l">{d.l} ft</b><b data-t="w">{d.w} ft</b><b data-t="deep">{d.deep} ft deep</b></div>
      </div>
      <div className="day" role="group" aria-label="Time of day">{([[false, 'Day'], [true, 'Evening']] as const).map(([v, n]) => <button key={n} type="button" aria-pressed={evening === v} onClick={() => setEvening(v)}>{n}</button>)}</div>
      <div className="panel">
        <h2 id="design-h">Design your pool</h2>
        <div className="tabs" role="tablist" aria-label="Design steps" onKeyDown={tabKey}>{TABS.map(([k, n]) => <button key={k} id={'tab-' + k} role="tab" type="button" aria-selected={tab === k} aria-controls="tab-body" tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}>{n}</button>)}</div>
        <div className="tab-body" id="tab-body" role="tabpanel" aria-labelledby={'tab-' + tab}>
          {tab === 'shape' && <>
            <fieldset className="kinds"><legend className="sr">Type of pool</legend>{(Object.keys(KINDS) as Kind[]).map((k) => <label key={k}><input type="radio" name="kind" checked={d.kind === k} onChange={() => set({ kind: k, ...(k === 'plunge' && d.l > 16 ? { l: 14, w: 9, deep: 4 } : {}) })} /><span>{KINDS[k].name}</span></label>)}</fieldset>
            <p className="hint">{KINDS[d.kind].text}</p>
            <Range id="len" label="Length" unit={`${metres(d.l)} m`} value={d.l} min={LIMITS.l[0]} max={LIMITS.l[1]} on={(n) => size('l', n)} />
            <Range id="wid" label="Width" unit={`${metres(d.w)} m`} value={d.w} min={LIMITS.w[0]} max={LIMITS.w[1]} on={(n) => size('w', n)} />
            <Range id="dep" label="Deepest point" unit={shallow(d) < d.deep ? `from ${shallow(d)} ft` : `${metres(d.deep)} m`} value={d.deep} min={LIMITS.deep[0]} max={LIMITS.deep[1]} on={(n) => set({ deep: n })} />
          </>}
          {tab === 'tile' && <fieldset className="tiles"><legend className="sr">Tile</legend>{(Object.keys(TILES) as Tile[]).map((k) => <label key={k}><input type="radio" name="tile" checked={d.tile === k} onChange={() => set({ tile: k })} /><i className={`sw sw-${k}`} aria-hidden="true" /><span><b>{TILES[k].name}</b><small>{TILES[k].text}</small></span></label>)}</fieldset>}
          {tab === 'extras' && <>
            <div className="extras">{([['jacuzzi', 'Jacuzzi', 'A warm tub beside the pool'], ['blade', 'Water blade', 'A sheet of falling water'], ['stars', 'Fibre-optic floor', 'Small points of light, seen in the evening']] as const).map(([k, n, t]) => <label key={k}><input type="checkbox" checked={d[k]} onChange={(e) => { set({ [k]: e.target.checked }); if (k === 'stars' && e.target.checked) setEvening(true); }} /><span><b>{n}</b><small>{t}</small></span></label>)}</div>
            <fieldset className="kinds"><legend>Underwater lights</legend>{(Object.keys(LIGHTS) as Light[]).map((k) => <label key={k}><input type="radio" name="light" checked={d.light === k} onChange={() => { set({ light: k }); if (k !== 'off') setEvening(true); }} /><span>{k === 'white' ? 'White' : k === 'rgb' ? 'Colour-changing' : 'None'}</span></label>)}</fieldset>
          </>}
        </div>
        <div className="sum">
          <p aria-live="polite"><b>{d.l} × {d.w} ft {KINDS[d.kind].name.toLowerCase()} pool</b><br /><span className="more">{TILES[d.tile].name}, about {litres(d).toLocaleString('en-US')} litres of water</span></p>
          <div className="near"><p>Built by Waterqo, close to this:</p><ul>{near.map((p) => <li key={p.id}><button type="button" onClick={() => onOpen(p)}><img src={`/img/p/${p.photos[0]!.id}-s.webp`} alt="" loading="lazy" width="72" height="54" /><span>{p.place.split(',')[0]}<small>{p.l} × {p.w} ft</small></span></button></li>)}</ul></div>
          <div className="go"><button type="button" className="btn" onClick={onQuote}>Get a quote for this pool</button><button type="button" className="link" onClick={copy}>Copy link</button><span role="status" className="copied">{copied}</span></div>
        </div>
      </div>
    </section>
  );
}
