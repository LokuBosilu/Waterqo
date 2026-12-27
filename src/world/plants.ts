import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './mats';

const col = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color) => {
  const p = g.attributes.position!, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i)).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
/** One feathered palm leaf along +x: a drooping spine with leaflets either side. */
function frond(len: number, n: number, droop: number, wide: number, seed: number, base: THREE.Color, tip: THREE.Color) {
  const r = rng(seed), pos: number[] = [], c: number[] = [], spine = (t: number) => new THREE.Vector3(len * (t - 0.12 * t * t * droop), len * (0.42 * t - 0.62 * droop * t * t), 0);
  const push = (a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, k: number) => { for (const v of [a, b, d]) pos.push(v.x, v.y, v.z); const q = base.clone().lerp(tip, k); for (let i = 0; i < 3; i++) c.push(q.r * (i === 2 ? 1.25 : 0.8), q.g * (i === 2 ? 1.25 : 0.8), q.b); };
  for (let i = 0; i < n; i++) {
    const t = 0.13 + (0.87 * i) / n, p = spine(t), p2 = spine(Math.min(1, t + 0.55 / n)), l = wide * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) * (0.85 + r() * 0.3);
    for (const s of [1, -1]) push(p, p2, new THREE.Vector3(p.x + l * 0.55, p.y - l * (0.34 + 0.3 * r()), s * l * 0.86), t * 0.6 + r() * 0.4);
  }
  for (let i = 0; i < 6; i++) { const a = spine(i / 6), b = spine((i + 1) / 6), w = 0.022 * len * (1 - i / 7) * 0.5; push(a.clone().setZ(w), a.clone().setZ(-w), b, 0.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  // light the leaves as a soft mass rather than as single hard triangles
  const nn = g.attributes.normal!; for (let i = 0; i < nn.count; i++) { const v = new THREE.Vector3(nn.getX(i), Math.abs(nn.getY(i)) + 0.9, nn.getZ(i)).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
const C = (h: string) => new THREE.Color(h);
export function palm(h: number, seed: number) {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [], lean = 0.5 + r() * 1.2, curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(lean * 0.15, h * 0.55, 0), new THREE.Vector3(lean, h, 0));
  const tr = new THREE.TubeGeometry(curve, 10, 0.15, 7).toNonIndexed(); const p = tr.attributes.position!;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h, m = curve.getPoint(Math.min(1, Math.max(0, y))), k = 1.25 - 0.55 * y; p.setX(i, m.x + (p.getX(i) - m.x) * k); p.setZ(i, p.getZ(i) * k); }
  tr.deleteAttribute('uv'); parts.push(col(tr, (_x, y) => C('#6f6455').multiplyScalar(0.8 + 0.25 * Math.sin(y * 16))));
  for (let i = 0; i < 21; i++) { const up = i / 21, f = frond(3.0 + r() * 0.8, 26, 0.5 + up * 1.7, 0.62, seed + i, C('#33551f'), C('#7d9a3a')); f.rotateY(i * 2.4 + r() * 0.4); f.translate(lean, h, 0); parts.push(f); }
  return mergeGeometries(parts)!;
}
export function areca(seed: number, h = 1.7) {
  const r = rng(seed), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 14; i++) { const f = frond(h * (0.7 + r() * 0.45), 20, 0.5 + r() * 0.7, 0.34 * h * 0.62, seed * 9 + i, C('#2f5a22'), C('#8fae45')); f.rotateZ(0.55 + r() * 0.55); f.rotateY(i * 2.4 + r()); f.translate((r() - 0.5) * 0.2, 0.05, (r() - 0.5) * 0.2); parts.push(f); }
  return mergeGeometries(parts)!;
}
/** A leafy mass: many small leaves scattered through a rounded shape. */
export function bush(seed: number, n: number, leaf: number, a = '#29481f', b = '#6b8f3a', sy = 0.8) {
  const r = rng(seed), pos: number[] = [], nor: number[] = [], c: number[] = [], A = C(a), B = C(b), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(); const k = 0.62 + 0.38 * Math.sqrt(r()), lump = 1 + 0.18 * Math.sin(v.x * 5 + seed) * Math.sin(v.z * 6 + v.y * 4);
    const px = v.x * k * lump, py = v.y * k * sy * lump, pz = v.z * k * lump; e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e); const s = leaf * (0.7 + r() * 0.7), t = (k - 0.62) / 0.38, cc = A.clone().lerp(B, t * (0.45 + 0.55 * (v.y * 0.5 + 0.5)) * (0.7 + r() * 0.5));
    for (const [x, y] of [[-0.45, 0], [0.45, 0], [0, 1.1], [-0.45, 0], [0, -0.9], [0.45, 0]] as const) { const w = new THREE.Vector3(x * s, y * s, 0).applyQuaternion(q); pos.push(px + w.x, py + w.y, pz + w.z); nor.push(v.x, v.y + 0.55, v.z); c.push(cc.r, cc.g, cc.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.normalizeNormals(); return g;
}
export function leafMaterial(time: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62 });
  m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
    float sway=smoothstep(0.,6.,position.y)*.10+.012; float ph=0.; 
    #ifdef USE_INSTANCING
      ph=instanceMatrix[3].x+instanceMatrix[3].z;
    #endif
    transformed.x+=sin(uT*.9+ph+position.z*.6)*sway; transformed.z+=cos(uT*.7+ph+position.x*.7)*sway;`); };
  return m;
}
export function scatter(g: THREE.BufferGeometry, m: THREE.Material, list: [number, number, number, number, number][], cast = true) {
  const i = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, s, r], k) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; o.updateMatrix(); i.setMatrixAt(k, o.matrix); }); i.castShadow = cast; i.receiveShadow = false; i.frustumCulled = false; return i;
}
