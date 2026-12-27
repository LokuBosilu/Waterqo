import { useEffect, useRef, useState } from 'react';
import { KINDS, type Kind, type Project } from '../../shared/pool';
import { PROJECTS } from '../content';
import { Plan } from './Plan';

const SIZES = { any: 'Any size', small: 'Up to 20 ft', mid: '21 to 35 ft', big: 'Over 35 ft' } as const; type Size = keyof typeof SIZES;
const EX: Record<string, string> = { jacuzzi: 'Jacuzzi', blade: 'Water blade', stars: 'Fibre-optic lights', rgb: 'Colour-changing lights', lanes: 'Training lanes', heated: 'Hot water' };
export const title = (p: Project) => (p.name ? `${p.name}, ${p.place.split(',')[0]}` : p.place);
const size = (p: Project) => (p.l ? `${p.l} × ${p.w} ft` : p.sizeNote ? `${p.sizeNote} shape,` : '');
const tile = (t: string) => t.replace('8 * 8', '8 × 8').replace('Sukubumi', 'Sukabumi stone').replace(/^Mosaic.*/, 'Mosaic').replace(/ Tile$/, ' tile');
const what = (p: Project) => KINDS[p.kind].name + (p.extras.length ? ` with ${p.extras.map((e) => EX[e]!.toLowerCase().replace('jacuzzi', 'Jacuzzi')).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : '');
const LEAD = ['kandy3', 'kandy', 'bokundara1', 'ad-sign', 'soul-beach', 'bluehillsresidencies', 'hotel-pinnalanda', 'maharagama', 'boralasgamuwa', 'weligama', 'pannipitiya', 'planters'];
const ORDER = [...PROJECTS].sort((a, b) => (LEAD.indexOf(a.id) + 1 || 99) - (LEAD.indexOf(b.id) + 1 || 99));

export function Pools({ onOpen }: { onOpen: (p: Project) => void }) {
  const [kind, setKind] = useState<Kind | 'any'>('any'), [sz, setSz] = useState<Size>('any'), [jac, setJac] = useState(false), [all, setAll] = useState(false);
  const list = ORDER.filter((p) => (kind === 'any' || p.kind === kind) && (sz === 'any' || (p.l > 0 && (sz === 'small' ? p.l <= 20 : sz === 'mid' ? p.l > 20 && p.l <= 35 : p.l > 35))) && (!jac || p.extras.includes('jacuzzi'))), lead = kind === 'any' && sz === 'any' && !jac, first = lead ? 13 : 12, show = all ? list : list.slice(0, first);
  const kinds = (Object.keys(KINDS) as Kind[]).filter((k) => PROJECTS.some((p) => p.kind === k));
  return (
    <section id="pools" className="sheet pools" aria-labelledby="pools-h">
      <div className="wrap">
        <div className="head"><h2 id="pools-h">{PROJECTS.length} finished pools, from Matara to Trincomalee</h2><p>The small blue plans are all drawn to the same scale, so you can compare one pool with another.</p></div>
        <div className="filters">
          <fieldset className="kinds"><legend className="sr">Type</legend>{(['any', ...kinds] as const).map((k) => <label key={k}><input type="radio" name="fk" checked={kind === k} onChange={() => setKind(k)} /><span>{k === 'any' ? 'All types' : KINDS[k].name}</span></label>)}</fieldset>
          <label className="sel"><span className="sr">Length</span><select value={sz} onChange={(e) => setSz(e.target.value as Size)}>{Object.entries(SIZES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <label className="tick"><input type="checkbox" checked={jac} onChange={(e) => setJac(e.target.checked)} /><span>With a Jacuzzi</span></label>
          <p role="status">{list.length === 1 ? '1 pool' : `${list.length} pools`}</p>
        </div>
        {list.length ? <ul className="grid">{show.map((p, i) => (
          <li key={p.id} className={i === 0 && lead ? 'lead' : undefined}><button type="button" className="card" onClick={() => onOpen(p)}>
            <img src={`/img/p/${p.photos[0]!.id}${i === 0 ? '' : '-s'}.webp`} alt="" loading="lazy" width={p.photos[0]!.w} height={p.photos[0]!.h} />
            <span className="cap"><span><b>{title(p)}</b><small>{[size(p), p.l ? KINDS[p.kind].name : KINDS[p.kind].name.toLowerCase()].filter(Boolean).join(' ')}</small></span><Plan l={p.l} w={p.w} kind={p.kind} jacuzzi={p.extras.includes('jacuzzi')} /></span>
          </button></li>))}</ul> : <p className="none">No finished pool matches all of that yet. <button type="button" className="link" onClick={() => { setKind('any'); setSz('any'); setJac(false); }}>Show all pools</button></p>}
        {list.length > first && <button type="button" className="btn ghost" aria-expanded={all} onClick={() => { setAll(!all); if (all) document.getElementById('pools')?.scrollIntoView(); }}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
      </div>
    </section>
  );
}

export function ProjectDialog({ p, onClose, onUse }: { p: Project | null; onClose: () => void; onUse: (p: Project) => void }) {
  const ref = useRef<HTMLDialogElement>(null), [i, setI] = useState(0);
  useEffect(() => { const d = ref.current!; setI(0); if (p && !d.open) d.showModal(); if (!p && d.open) d.close(); document.documentElement.classList.toggle('locked', !!p); }, [p]);
  const n = p?.photos.length ?? 0, go = (k: number) => setI((x) => (x + k + n) % n);
  return (
    <dialog ref={ref} className="dlg" aria-labelledby="dlg-h" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={(e) => { if (n > 1 && e.key === 'ArrowRight') go(1); if (n > 1 && e.key === 'ArrowLeft') go(-1); }}>
      {p && <div className="dlg-in">
        <figure><img key={p.photos[i]?.id} src={`/img/p/${(p.photos[i] ?? p.photos[0]!).id}.webp`} alt={`${title(p)}, photo ${i + 1} of ${n}`} />
          {n > 1 && <div className="thumbs">{p.photos.map((f, k) => <button key={f.id} type="button" aria-label={`Photo ${k + 1}`} aria-current={k === i} onClick={() => setI(k)}><img src={`/img/p/${f.id}-s.webp`} alt="" /></button>)}</div>}</figure>
        <div className="dlg-t"><h2 id="dlg-h">{title(p)}</h2>
          <dl>{size(p) && <><dt>Size</dt><dd>{size(p).replace(',', '')}</dd></>}<dt>Type</dt><dd>{what(p)}</dd>{p.tile && <><dt>Tile</dt><dd>{tile(p.tile)}</dd></>}{p.architect && <><dt>Architect</dt><dd>{p.architect}</dd></>}</dl>
          <button type="button" className="btn" onClick={() => onUse(p)}>Start my design from this pool</button></div>
        <button type="button" className="x" onClick={onClose} aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
      </div>}
    </dialog>
  );
}
