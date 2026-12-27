import type { Topic } from '../../shared/enquiry';
import { EQUIPMENT, FAQ, REVIEWS } from '../content';

export function Services({ ask }: { ask: (t: Topic) => void }) {
  return (
    <section id="services" className="sheet services" aria-labelledby="services-h">
      <div className="wrap">
        <h2 id="services-h">Not only pools</h2>
        <div className="svc">
          <article className="svc-a"><img src="/img/p/hotel-pinnalanda-3.webp" alt="A round mosaic Jacuzzi beside a curved pool above a river, Hotel Pinnalanda" loading="lazy" width="1024" height="768" /><h3>Jacuzzis</h3><p>Built into your pool, set in the garden, or indoors. This one is at Hotel Pinnalanda in Pinnawela.</p><button type="button" className="link" onClick={() => ask('spa')}>Ask about a Jacuzzi</button></article>
          <article className="svc-b"><img src="/img/s/sauna-3.webp" alt="A pine sauna with slatted benches, a stove, a bucket and a ladle" loading="lazy" width="720" height="960" /><h3>Saunas and steam rooms</h3><p>Dry heat in cedar or hemlock, or wet heat in a steam room. Made to fit the space you have.</p><button type="button" className="link" onClick={() => ask('spa')}>Ask about a sauna</button></article>
          <article className="svc-c"><h3>Water parks and splash pads</h3><p>Slides, spray features and shallow play areas for hotels, schools and public parks, with non-slip floors and safe water circulation.</p><button type="button" className="link" onClick={() => ask('park')}>Ask about a water park</button></article>
        </div>
        <div className="fix">
          <div className="fix-t"><h3>Old pool? Keep it.</h3><p>Waterqo finds leaks, replaces broken tiles, clears blocked channels and changes tired pumps. This is the same pool before and after the work.</p><button type="button" className="btn ghost" onClick={() => ask('repair')}>Ask about a repair</button></div>
          <figure><div className="ba"><img src="/img/s/before.webp" alt="The pool empty, with worn blue tiles, during cleaning" loading="lazy" width="960" height="720" /><img src="/img/s/after.webp" alt="The same pool full of clear blue water" loading="lazy" width="960" height="720" /></div><figcaption><span>Before</span><span>After</span></figcaption></figure>
        </div>
      </div>
    </section>
  );
}
const Coil = () => <svg viewBox="0 0 120 120" className="coil" aria-hidden="true">{[46, 40, 34, 28].map((r, i) => <circle key={r} cx={60 + i} cy={60 + i} r={r} />)}<path d="M106 60c0 30 6 44 12 50" /></svg>;
export function Equipment({ items, toggle, ask }: { items: string[]; toggle: (id: string) => void; ask: () => void }) {
  return (
    <section id="equipment" className="sheet equip" aria-labelledby="equip-h">
      <div className="wrap">
        <div className="head"><h2 id="equip-h">Equipment and chemicals</h2><p>Waterqo supplies pumps, filters, lights, fittings and pool chemicals. Tick what you need and ask for today’s prices in one message.</p></div>
        <ul className="eq">{EQUIPMENT.map((e) => { const on = items.includes(e.id); return <li key={e.id}><label><input type="checkbox" checked={on} onChange={() => toggle(e.id)} /><span className="eq-i">{e.id === 'hose' ? <Coil /> : <img src={`/img/s/eq-${e.id}.webp`} alt="" loading="lazy" />}</span><b>{e.name}</b><small>{e.use}{e.note && <><br />{e.note}</>}</small><span className="add">{on ? 'On your list' : 'Add to list'}</span></label></li>; })}</ul>
        <div className="eq-f"><p>Brands they stock include Emaux, Jazzi and:</p><div className="brands"><img src="/img/s/brand-laswim.webp" alt="Laswim" loading="lazy" /><img src="/img/s/brand-astral.webp" alt="AstralPool" loading="lazy" /><img src="/img/s/brand-minder.webp" alt="Minder" loading="lazy" /></div><button type="button" className="btn" onClick={ask}>{items.length ? `Ask for prices (${items.length})` : 'Ask for prices'}</button></div>
      </div>
    </section>
  );
}
export function Reviews() {
  const [a, ...rest] = REVIEWS;
  return (
    <section className="sheet reviews" aria-labelledby="rev-h">
      <div className="wrap"><h2 id="rev-h" className="sr">What customers say</h2>
        <figure className="big"><blockquote>{a.q}</blockquote><figcaption>{a.who}</figcaption></figure>
        <div className="small">{rest.map((r) => <figure key={r.who}><blockquote>{r.q}</blockquote><figcaption>{r.who}</figcaption></figure>)}</div>
        <p className="src">Customer reviews, shortened, from <a href="https://waterqoswimmingpools.com/" target="_blank" rel="noreferrer">waterqoswimmingpools.com</a></p></div>
    </section>
  );
}
export function Faq() {
  return <section className="sheet faq" aria-labelledby="faq-h"><div className="wrap two"><div><h2 id="faq-h">Before you ask</h2><p>Waterqo Swimming Pools (Pvt) Ltd started in 2018 with a team that already had two decades in the trade.</p></div><div>{FAQ.map((f) => <details key={f.q} name="faq"><summary>{f.q}</summary><p>{f.a}</p></details>)}</div></div></section>;
}
