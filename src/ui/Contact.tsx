import { useRef, useState } from 'react';
import { describe, type Design } from '../../shared/pool';
import { buildEnquiry, TOPICS, type Result, type Topic } from '../../shared/enquiry';
import { EQUIPMENT, PHONE, PHONE2 } from '../content';

export interface ContactProps { topic: Topic | ''; setTopic: (t: Topic | '') => void; design: Design; useDesign: boolean; setUseDesign: (b: boolean) => void; items: string[]; setItems: (i: string[]) => void }
export function Contact({ topic, setTopic, design, useDesign, setUseDesign, items, setItems }: ContactProps) {
  const [v, setV] = useState({ name: '', phone: '', place: '', message: '' }), [r, setR] = useState<Result | null>(null), [busy, setBusy] = useState(false), form = useRef<HTMLFormElement>(null), done = useRef<HTMLDivElement>(null);
  const errors = r && !r.ok ? r.errors : {}, names = items.map((i) => EQUIPMENT.find((e) => e.id === i)!.name);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setV({ ...v, [k]: e.target.value }); if (r) setR(null); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); const body = { ...v, topic, design: topic === 'pool' && useDesign ? design : null, items: names }; let res = buildEnquiry(body);
    if (res.ok) try { const q = await fetch('/api/enquiry', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) }); res = (await q.json()) as Result; if (typeof res?.ok !== 'boolean') throw new Error(); } catch { res = buildEnquiry(body); } // still works if the server cannot be reached
    setBusy(false); setR(res); requestAnimationFrame(() => { if (res.ok) done.current?.focus(); else form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); });
  };
  const field = (k: 'name' | 'phone' | 'place', label: string, p: React.InputHTMLAttributes<HTMLInputElement>) => <div className="f"><label htmlFor={'f-' + k}>{label}</label><input id={'f-' + k} value={v[k]} onChange={set(k)} aria-invalid={k in errors || undefined} aria-describedby={k in errors ? 'e-' + k : undefined} {...p} />{k !== 'place' && errors[k] && <p className="err" id={'e-' + k}>{errors[k]}</p>}</div>;
  return (
    <section id="contact" className="sheet contact" aria-labelledby="contact-h">
      <div className="wrap two">
        <div className="where">
          <h2 id="contact-h">Ask Waterqo for a quote</h2>
          <p>Fill this in and your message is written for you. You send it yourself, on WhatsApp or by email.</p>
          <dl><dt>Call or WhatsApp</dt><dd><a href="tel:+94711168155">{PHONE}</a><br /><a href="tel:+94778087883">{PHONE2}</a></dd><dt>Email</dt><dd><a href="mailto:info@waterqoswimmingpools.com">info@waterqoswimmingpools.com</a></dd><dt>Office</dt><dd>No. 831/A, 1/1, Kotte Road, Ethul Kotte<br /><a href="https://www.google.com/maps/search/?api=1&query=Waterqo+Swimming+Pools+Kotte+Road+Ethul+Kotte" target="_blank" rel="noreferrer">Open in Google Maps</a></dd><dt>Open</dt><dd>Monday to Saturday, from 8 am</dd></dl>
          <img src="/img/s/office.webp" alt="The Waterqo office on Kotte Road, with desks and a seating area" loading="lazy" width="1400" height="630" />
        </div>
        {r?.ok ? <div className="done" ref={done} tabIndex={-1} aria-labelledby="done-h"><h3 id="done-h">Your message is ready</h3><p>Nothing has been sent yet. Choose how to send it.</p><pre>{r.text}</pre><div className="go"><a className="btn" href={r.whatsapp} target="_blank" rel="noreferrer">Send on WhatsApp</a><a className="btn ghost" href={r.mailto}>Send by email</a><button type="button" className="link" onClick={() => setR(null)}>Change something</button></div></div> :
        <form ref={form} onSubmit={submit} noValidate>
          <div className="f"><label htmlFor="f-topic">What do you need?</label><select id="f-topic" value={topic} onChange={(e) => { setTopic(e.target.value as Topic); if (r) setR(null); }} aria-invalid={!!errors.topic || undefined} aria-describedby={errors.topic ? 'e-topic' : undefined}><option value="">Choose one</option>{Object.entries(TOPICS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>{errors.topic && <p className="err" id="e-topic">{errors.topic}</p>}</div>
          {topic === 'pool' && <div className="att"><label className="tick"><input type="checkbox" checked={useDesign} onChange={(e) => setUseDesign(e.target.checked)} /><span>Include my design</span></label>{useDesign && <ul>{describe(design).map((l) => <li key={l}>{l}</li>)}</ul>}</div>}
          {items.length > 0 && <div className="att"><b>Equipment on your list</b><ul>{items.map((i, k) => <li key={i}>{names[k]}<button type="button" className="link" onClick={() => setItems(items.filter((x) => x !== i))} aria-label={`Remove ${names[k]}`}>Remove</button></li>)}</ul></div>}
          <div className="pair">{field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}{field('phone', 'Phone number', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', maxLength: 30 })}</div>
          {field('place', 'Where is the pool? (town or area)', { maxLength: 80, autoComplete: 'address-level2' })}
          <div className="f"><label htmlFor="f-msg">Anything else? (optional)</label><textarea id="f-msg" rows={3} maxLength={1200} value={v.message} onChange={set('message')} aria-invalid={!!errors.message || undefined} aria-describedby={errors.message ? 'e-msg' : undefined} />{errors.message && <p className="err" id="e-msg">{errors.message}</p>}</div>
          <button className="btn" disabled={busy}>{busy ? 'Writing…' : 'Write my message'}</button>
        </form>}
      </div>
    </section>
  );
}
