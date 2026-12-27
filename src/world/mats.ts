import * as THREE from 'three';
/** Values every material reads, so the whole scene changes together. */
export const G = {
  uHole: { value: new THREE.Vector4(2.3, 4.6, 0, 0) }, // outer half width, half length, cut on/off, height above ground
  uPave: { value: new THREE.Vector4(6, 6, 1, 0) },     // half extents of paving and how much of it is laid
  uNight: { value: 0 },
};
const loader = new THREE.TextureLoader();
export const pending: Promise<unknown>[] = [];
export function tex(name: string, color = true) {
  let done!: () => void; pending.push(new Promise<void>((r) => (done = r)));
  const t = loader.load(`/tex/${name}.webp`, () => done(), undefined, () => done());
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = THREE.SRGBColorSpace; return t;
}
type Opt = { scale?: number; rough?: number; tint?: THREE.ColorRepresentation; normal?: number; cut?: 'lawn' | 'pave'; turn?: boolean; metal?: number };
/** A textured material whose pattern is fixed in the world, so parts can be resized without stretching it. */
export function surface(name: string, o: Opt = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tex(name), normalMap: o.normal === 0 ? null : tex(name + '_n', false), roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, color: o.tint ?? '#fff' });
  if (o.normal) m.normalScale.setScalar(o.normal);
  const s = (1 / (o.scale ?? 2)).toFixed(4), n = m.normalMap ? 'vNormalMapUv=wuv;' : '';
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld;').replace('#include <uv_vertex>', `#include <uv_vertex>
      mat4 wm=modelMatrix;
      #ifdef USE_INSTANCING
        wm=modelMatrix*instanceMatrix;
      #endif
      vec3 wp0=(wm*vec4(position,1.)).xyz; vWorld=wp0; vec3 wn0=abs(normalize(mat3(wm)*normal));
      vec2 wuv=(wn0.y>.6?wp0.xz:(wn0.x>wn0.z?wp0.zy:wp0.xy))*${s}; ${o.turn ? 'wuv=wuv.yx;' : ''} vMapUv=wuv; ${n}`);
    let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld; uniform vec4 uHole,uPave; float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}');
    if (o.cut) f = f.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      vec2 ap=abs(vWorld.xz)-uHole.xy; if(uHole.z>.5&&max(ap.x,ap.y)<0.) discard;
      ${o.cut === 'pave' ? 'vec2 sl=floor(vWorld.xz/vec2(.6)); float dd=clamp(max(ap.x,ap.y)/3.2,0.,1.); if(dd*.6+hh(sl)*.4>uPave.z*1.02) discard;' : ''}`);
    if (o.cut === 'lawn') f = f.replace('#include <map_fragment>', `#include <map_fragment>
      vec4 far=texture2D(map,vMapUv*.31+.4); diffuseColor.rgb=mix(diffuseColor.rgb,far.rgb*diffuse,.45);
      float patches=sin(vWorld.x*.7+sin(vWorld.z*.5))*sin(vWorld.z*.6+1.3)*.5+.5; diffuseColor.rgb*=mix(vec3(.86,.95,.72),vec3(1.06,1.12,.82),patches);`);
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `w${s}${o.cut ?? ''}${o.turn ? 't' : ''}${n ? 'n' : ''}`;
  return m;
}
export const plain = (color: THREE.ColorRepresentation, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
/** Something that glows once the evening comes. */
export const lamp = (color: THREE.ColorRepresentation, night: number, day = 0.03) => { const m = new THREE.MeshStandardMaterial({ color, emissive: color, roughness: 1 }); m.userData = { night, day }; return m; };
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export function box(p: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, cast = true) {
  const b = new THREE.Mesh(BOX, m); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; p.add(b); return b;
}
export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
