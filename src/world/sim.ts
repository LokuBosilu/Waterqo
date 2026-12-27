import * as THREE from 'three';
import { CAUSTIC_F, FULL_V, SIM_F } from './glsl';

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene().add(quad), cam = new THREE.Camera(); quad.frustumCulled = false;
export function draw(r: THREE.WebGLRenderer, m: THREE.Material, to: THREE.WebGLRenderTarget) { quad.material = m; const was = r.getRenderTarget(); r.setRenderTarget(to); r.render(scene, cam); r.setRenderTarget(was); }

/** Ripples on the pool: each drop spreads, meets the walls and dies away. */
export class Ripples {
  size = new THREE.Vector2(4.6, 9.2); private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private m: THREE.ShaderMaterial; private queue: THREE.Vector4[] = []; private quiet = 0;
  constructor(private r: THREE.WebGLRenderer, w = 128, h = 256) {
    const mk = () => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.a = mk(); this.b = mk();
    this.m = new THREE.ShaderMaterial({ vertexShader: FULL_V, fragmentShader: SIM_F, depthTest: false, depthWrite: false, uniforms: { uPrev: { value: null }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uSize: { value: this.size }, uDrop: { value: new THREE.Vector4() }, uDamp: { value: 0.988 } } });
  }
  get texture() { return this.a.texture; }
  drop(x: number, z: number, radius: number, strength: number) { if (this.queue.length < 14) this.queue.push(new THREE.Vector4(x, z, radius, strength)); this.quiet = 0; }
  step(n: number) {
    if (this.quiet++ > 700) return; // still water costs nothing
    for (let i = 0; i < Math.max(n, Math.min(4, this.queue.length)); i++) {
      this.m.uniforms.uDrop!.value.copy(this.queue.shift() ?? ZERO); this.m.uniforms.uPrev!.value = this.a.texture; draw(this.r, this.m, this.b); [this.a, this.b] = [this.b, this.a];
    }
  }
}
const ZERO = new THREE.Vector4();
export function causticTexture(r: THREE.WebGLRenderer) {
  const t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  draw(r, new THREE.ShaderMaterial({ vertexShader: FULL_V, fragmentShader: CAUSTIC_F, depthTest: false }), t); return t.texture;
}
/** Small wind waves as slopes, made from waves that repeat exactly at the edges. */
export function waveTexture(n = 256) {
  const d = new Uint8Array(n * n * 4), W: [number, number, number, number][] = []; let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 34; i++) { const k = 1 + Math.floor(r() * 3) + Math.floor((i / 34) * 15), a = r() * 6.283; W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.283, 1 / (0.8 + k * 0.42)]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = 0, gy = 0; for (const [a, b, p, m] of W) { const q = Math.cos(((a * x + b * y) / n) * 6.28318 + p) * m, l = Math.hypot(a, b) || 1; gx += (q * a) / l; gy += (q * b) / l; } const i = (y * n + x) * 4; d[i] = 127.5 + gx * 34; d[i + 1] = 127.5 + gy * 34; d[i + 2] = 0; d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
