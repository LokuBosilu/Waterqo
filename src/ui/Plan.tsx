import type { Kind } from '../../shared/pool';
/** A pool seen from above, drawn to scale: 1 unit is 1 foot. Every plan on a page shares the same scale. */
export function Plan({ l, w, kind, jacuzzi, max = 72, title }: { l: number; w: number; kind: Kind; jacuzzi?: boolean; max?: number; title?: string }) {
  const e = 1.4, H = 32;
  return (
    <svg className="plan" viewBox={`${-e - 1} ${-e - 1} ${max + 2 * e + 2} ${H + 2 * e + 2}`} preserveAspectRatio="xMinYMin meet" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {l ? <>
        <rect x={-e} y={-e} width={l + 2 * e} height={w + 2 * e} className={kind === 'skimmer' ? 'plan-cope' : 'plan-channel'} />
        <rect width={l} height={w} className="plan-water" />
        {kind === 'infinity' && <rect x={l} y={-e} width={e + 0.2} height={w + 2 * e} className="plan-open" />}
        {jacuzzi && <circle cx={Math.min(4, w / 2)} cy={w - Math.min(3.6, w / 2)} r={Math.min(2.6, w / 2.6)} className="plan-spa" />}
      </> : <path d="M2 14C2 3 14 0 22 4s14 1 17 8-6 14-14 13-9-2-14 0S2 22 2 14z" className="plan-water plan-free" />}
    </svg>
  );
}
