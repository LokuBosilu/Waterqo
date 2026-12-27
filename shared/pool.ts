export type Kind = 'overflow' | 'skimmer' | 'infinity' | 'plunge' | 'raised';
export type Tile = 'blue' | 'white' | 'wall' | 'sukabumi' | 'slate';
export type Light = 'white' | 'rgb' | 'off';
export interface Design { kind: Kind; l: number; w: number; deep: number; tile: Tile; jacuzzi: boolean; blade: boolean; stars: boolean; light: Light }
export interface Photo { id: string; w: number; h: number }
export interface Project { id: string; n: number; place: string; name: string; l: number; w: number; sizeNote: string; kind: Kind; extras: string[]; tile: string; architect?: string; photos: Photo[] }

export const FT = 0.3048;
export const LIMITS = { l: [10, 70], w: [5, 30], deep: [3, 8] } as const;
export const START: Design = { kind: 'overflow', l: 30, w: 15, deep: 5, tile: 'blue', jacuzzi: false, blade: true, stars: false, light: 'white' };

export const KINDS: Record<Kind, { name: string; text: string }> = {
  overflow: { name: 'Overflow', text: 'Water sits level with the deck and runs into a channel around the edge. Waterqo calls it the safest and most hygienic type.' },
  skimmer: { name: 'Skimmer', text: 'Water sits a little below the edge. Openings in the wall pull leaves and dirt off the surface.' },
  infinity: { name: 'Infinity', text: 'One edge disappears, so the water seems to run into the view. Best on a slope or a rooftop.' },
  plunge: { name: 'Plunge', text: 'Small and simple, for cooling off. Fits a courtyard or a narrow garden.' },
  raised: { name: 'Above ground', text: 'The pool stands above the ground with a clad wall and steps up to it. Useful where you cannot dig deep.' },
};
export const TILES: Record<Tile, { name: string; text: string }> = {
  blue: { name: 'Blue glass mosaic', text: 'Deep blue water' },
  white: { name: 'White mosaic', text: 'Pale, bright water' },
  wall: { name: '8 × 8 wall tile', text: 'Clear pool blue' },
  sukabumi: { name: 'Sukabumi stone', text: 'Green, natural water' },
  slate: { name: 'Slate', text: 'Dark, mirror-like water' },
};
export const LIGHTS: Record<Light, string> = { white: 'White lights', rgb: 'Colour-changing lights', off: 'No lights' };

const clamp = (v: unknown, [a, b]: readonly [number, number] | readonly number[], d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b!, Math.max(a!, n)) : d; };
const pick = <T extends string>(v: unknown, o: Record<T, unknown>, d: T): T => (typeof v === 'string' && Object.hasOwn(o, v) ? (v as T) : d);
const yes = (v: unknown) => v === true || v === '1' || v === 'true';

/** Turns anything (a link, a form, a request) into a design that is safe to build. */
export function cleanDesign(x: Record<string, unknown> | null | undefined): Design {
  const d = x ?? {};
  let l = clamp(d.l, LIMITS.l, START.l), w = clamp(d.w, LIMITS.w, START.w);
  if (w > l) [l, w] = [Math.max(w, LIMITS.l[0]), Math.min(l, LIMITS.w[1])];
  return { kind: pick(d.kind, KINDS, START.kind), l, w, deep: clamp(d.deep, LIMITS.deep, START.deep), tile: pick(d.tile, TILES, START.tile), jacuzzi: yes(d.jacuzzi), blade: yes(d.blade), stars: yes(d.stars), light: pick(d.light, LIGHTS, START.light) };
}
export const shallow = (d: Design) => (d.kind === 'plunge' ? d.deep : Math.min(3.5, d.deep));
export const meanDepth = (d: Design) => (d.deep + shallow(d)) / 2;
/** Litres of water, from length x width x average depth. */
export const litres = (d: Design) => Math.round((d.l * d.w * meanDepth(d) * 28.3168) / 500) * 500;
export const metres = (ft: number) => (ft * FT).toFixed(1);
export const extrasOf = (d: Design) => [d.jacuzzi && 'Jacuzzi', d.blade && 'Water blade', d.stars && 'Fibre-optic floor lights', d.light !== 'off' && LIGHTS[d.light]].filter(Boolean) as string[];
export const toQuery = (d: Design) => new URLSearchParams(Object.entries(d).map(([k, v]) => [k, v === true ? '1' : v === false ? '0' : String(v)])).toString();

export function describe(d: Design): string[] {
  return [`Type: ${KINDS[d.kind].name}`, `Size: ${d.l} × ${d.w} ft (${metres(d.l)} × ${metres(d.w)} m)`, `Depth: ${shallow(d) === d.deep ? `${d.deep} ft` : `${shallow(d)} to ${d.deep} ft`}`, `Tile: ${TILES[d.tile].name}`, `Extras: ${extrasOf(d).join(', ') || 'none'}`, `Water: about ${litres(d).toLocaleString('en-US')} litres`];
}
/** Pools Waterqo has already built, closest to this design first. */
export function similar(d: Design, all: Project[], n = 3): Project[] {
  const score = (p: Project) => Math.abs(p.l - d.l) + Math.abs(p.w - d.w) * 1.6 + (p.kind === d.kind ? 0 : 7) + (d.jacuzzi !== p.extras.includes('jacuzzi') ? 2 : 0) + (d.blade !== p.extras.includes('blade') ? 2 : 0);
  return all.filter((p) => p.l).sort((a, b) => score(a) - score(b)).slice(0, n);
}
/** The closest design to a finished project, so a buyer can start from a real pool. */
export function fromProject(p: Project): Design {
  const t = p.tile.toLowerCase();
  return cleanDesign({ kind: p.kind, l: p.l || 20, w: p.w || 10, deep: p.kind === 'plunge' ? 4 : 5, tile: /white/.test(t) ? 'white' : /suk/.test(t) ? 'sukabumi' : /slate|stone/.test(t) ? 'slate' : /8/.test(t) ? 'wall' : 'blue', jacuzzi: p.extras.includes('jacuzzi'), blade: p.extras.includes('blade'), stars: p.extras.includes('stars'), light: p.extras.includes('rgb') ? 'rgb' : 'white' });
}
