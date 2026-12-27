import { cleanDesign, describe, type Design } from './pool.ts';
export const WHATSAPP = '94711168155', EMAIL = 'info@waterqoswimmingpools.com';
export const TOPICS = { pool: 'A new swimming pool', repair: 'Repair or renovate a pool', spa: 'Jacuzzi, sauna or steam room', park: 'Water park or splash pad', equipment: 'Equipment and chemicals', care: 'Pool cleaning and servicing' } as const;
export type Topic = keyof typeof TOPICS;
export interface Enquiry { name: string; phone: string; place: string; topic: Topic; message: string; design: Design | null; items: string[] }
export type Result = { ok: true; text: string; whatsapp: string; mailto: string } | { ok: false; errors: Partial<Record<'name' | 'phone' | 'topic' | 'message', string>> };
const line = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : '');
const para = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n) : '');

/** Checks an enquiry and writes the message. Nothing is stored: the buyer sends it from their own phone or email. */
export function buildEnquiry(raw: unknown): Result {
  const b = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, errors: Extract<Result, { ok: false }>['errors'] = {};
  const name = line(b.name, 80), phone = line(b.phone, 30), place = line(b.place, 80), message = para(b.message, 1200), topic = typeof b.topic === 'string' && Object.hasOwn(TOPICS, b.topic) ? (b.topic as Topic) : null;
  const items = Array.isArray(b.items) ? b.items.map((i) => line(i, 80)).filter(Boolean).slice(0, 20) : [], design = b.design && typeof b.design === 'object' ? cleanDesign(b.design as Record<string, unknown>) : null;
  if (name.length < 2) errors.name = 'Enter your name so Waterqo knows who to call.';
  if (!/^[+(\d][\d\s().-]*$/.test(phone) || phone.replace(/\D/g, '').length < 9) errors.phone = 'Enter a phone number with at least 9 digits, like 071 234 5678.';
  if (!topic) errors.topic = 'Choose what you need.';
  if (topic === 'equipment' && !items.length && !message) errors.message = 'Add an item from the equipment list, or write what you need.';
  if (Object.keys(errors).length || !topic) return { ok: false, errors };
  const out = ['Hello Waterqo, I would like a quote.', '', `Name: ${name}`, `Phone: ${phone}`]; if (place) out.push(`Place: ${place}`); out.push(`I need: ${TOPICS[topic]}`);
  if (design && topic === 'pool') out.push('', 'My pool design:', ...describe(design).map((l) => `- ${l}`));
  if (items.length) out.push('', 'Equipment:', ...items.map((i) => `- ${i}`));
  if (message) out.push('', message);
  const text = out.join('\n');
  return { ok: true, text, whatsapp: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, mailto: `mailto:${EMAIL}?subject=${encodeURIComponent(`Quote request: ${TOPICS[topic]}`)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}` };
}
