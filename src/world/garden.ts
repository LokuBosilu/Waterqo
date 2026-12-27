import * as THREE from 'three';
import { areca, bush, leafMaterial, palm, scatter } from './plants';
import { box, lamp, pending, plain, rng, surface, tex } from './mats';

export const time = { value: 0 };
/** House, walls, planting and the hills behind. Parts sit in groups so they can move when the pool changes size. */
export function makeGarden() {
  const root = new THREE.Group(), house = new THREE.Group(), left = new THREE.Group(), far = new THREE.Group(), view = new THREE.Group(); root.add(house, left, far, view);
  const lamps: THREE.MeshStandardMaterial[] = []; const glow = (c: string, n: number, d = 0.02) => { const m = lamp(c, n, d); lamps.push(m); return m; };
  const white = plain('#eceae4', 0.92), dark = plain('#23272a', 0.45, 0.4), timber = surface('wood', { scale: 1.6, rough: 0.6, tint: new THREE.Color(1.45,1.0,.68) }), timberV = surface('wood', { scale: 1.6, rough: 0.6, tint: new THREE.Color(1.25,.82,.52), turn: true }), stone = surface('stone', { scale: 1.7, tint: new THREE.Color(1.5,1.75,2.1), rough: 0.95 }), roof = surface('roof', { scale: 2.2, tint: '#c4a090', rough: 0.9 });
  const warm = glow('#ffbf7d', 0.62, 0.05), ceil = glow('#ffcf96', 0.9, 0.06), bulb = glow('#ffe0b0', 5, 0.3), floor = plain('#b7a690', 0.5);
  const glass = new THREE.MeshStandardMaterial({ color: '#9db6bb', roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.17, envMapIntensity: 2.4, depthWrite: false });

  // --- the house: long veranda, tiled roof with deep eaves
  const H = house;
  box(H, white, 7, 5, 13.4, 3.6, -2.55, -1.6, false); box(H, floor, 7, 0.16, 13.4, 3.6, 0.08, -1.6, false); // ground floor slab
  box(H, white, 0.25, 3.0, 13.2, 6.4, 1.6, -1.6); box(H, warm, 0.04, 2.7, 12.8, 6.24, 1.5, -1.6, false); // back wall
  box(H, white, 5.2, 3.0, 0.25, 3.8, 1.6, -8.2); box(H, white, 5.2, 3.0, 0.25, 3.8, 1.6, 5.0); box(H, stone, 4.4, 2.86, 0.3, 4.2, 1.58, 0.4);
  box(H, white, 7.4, 0.32, 13.8, 3.3, 3.2, -1.6); box(H, timber, 7.1, 0.03, 13.4, 3.3, 3.03, -1.6, false); // first floor slab, timber soffit
  for (let z = -7.4; z <= 4.4; z += 1.48) { box(H, dark, 0.05, 2.84, 0.05, 1.5, 1.58, z, false); box(H, bulb, 0.09, 0.02, 0.09, 0.6, 3.0, z + 0.7, false); }
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.84).rotateY(-Math.PI / 2), glass); gl.position.set(1.52, 1.58, -1.6); H.add(gl);
  for (const z of [-7.9, -3.7, 0.5, 4.7]) box(H, white, 0.28, 2.95, 0.28, 0.05, 1.55, z); // columns
  // a lived-in room behind the glass
  const cloth = plain('#5f6f78', 1), oak = plain('#7a5236', 0.6);
  box(H, cloth, 0.95, 0.42, 2.6, 4.9, 0.4, -5.2); box(H, cloth, 0.25, 0.5, 2.6, 5.35, 0.75, -5.2); box(H, oak, 0.7, 0.06, 1.3, 3.6, 0.5, -5.2); box(H, oak, 1.0, 0.06, 2.4, 3.9, 0.9, 2.6); for (const z of [1.7, 2.3, 2.9, 3.5]) { box(H, dark, 0.42, 0.05, 0.42, 3.1, 0.6, z); box(H, dark, 0.05, 0.5, 0.42, 2.9, 0.85, z); }
  for (const z of [1.9, 2.6, 3.3]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), bulb); s.position.set(3.9, 2.1, z); H.add(s); }
  box(H, glow('#ffd9a8', 1.6, 0.1), 0.03, 0.9, 1.4, 6.2, 1.9, -5.2, false);
  // upper floor
  box(H, white, 5.2, 2.75, 6.6, 4.2, 4.72, 1.6); box(H, white, 4.4, 2.75, 6.8, 4.6, 4.72, -5.0); box(H, ceil, 0.04, 2.1, 5.6, 2.38, 4.6, -5.0, false);
  for (let z = -7.9; z < -4.7; z += 0.13) box(H, timberV, 0.07, 2.6, 0.045, 0.55, 4.68, z);
  const g2 = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.95).rotateY(-Math.PI / 2), glass); g2.position.set(-0.3, 3.86, -5.1); H.add(g2); box(H, dark, 0.05, 0.05, 6.3, -0.3, 4.36, -5.1, false);
  for (const z of [-7.0, -5.6, -4.2, -2.8]) box(H, dark, 0.05, 2.2, 0.05, 2.34, 4.6, z, false);
  box(H, dark, 0.06, 1.7, 2.3, 1.58, 4.8, 1.7, false); box(H, ceil, 0.03, 1.55, 2.12, 1.55, 4.8, 1.7, false); box(H, dark, 0.05, 1.6, 0.05, 1.53, 4.8, 1.7, false);
  { // hipped roof
    const x0 = -1.3, x1 = 8.1, z0 = -9.6, z1 = 6.4, y0 = 6.05, y1 = 8.35, xm = (x0 + x1) / 2, a = z0 + 4.7, b = z1 - 4.7, v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [xm, y1, a], [xm, y1, b]], t = [[3, 5, 4], [3, 4, 0], [1, 4, 5], [1, 5, 2], [0, 4, 1], [2, 5, 3]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((f) => f.flatMap((i) => v[i]!)), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, roof); (m.material as THREE.Material).side = THREE.DoubleSide; m.castShadow = true; H.add(m);
    box(H, timber, 9.3, 0.04, 15.9, xm, y0 - 0.02, (z0 + z1) / 2); for (const [w, d, x, z] of [[0.08, 16, x0, -1.6], [0.08, 16, x1, -1.6], [9.4, 0.08, xm, z0], [9.4, 0.08, xm, z1]] as const) box(H, dark, w, 0.2, d, x, y0 - 0.02, z, false);
  }
  for (const z of [-7.9, -4.2, 0.5, 4.7]) box(H, white, 0.2, 2.75, 0.2, -0.15, 4.7, z);

  // --- garden wall and planting on the left
  const leaf = leafMaterial(time), R = rng(5);
  box(left, white, 0.24, 2.3, 34, -0.9, 1.15, -2); box(left, plain('#6b6d6c', 0.7), 0.34, 0.07, 34, -0.9, 2.33, -2);
  const soil = surface('soil', { scale: 1.5 }); box(left, soil, 1.3, 0.1, 30, -0.1, 0.02, -2, false);
  const beds: [number, number, number, number, number][] = [], shr: typeof beds = [], arc: typeof beds = [];
  for (let i = 0; i < 30; i++) { const z = 9 - i * 0.85; if (i % 3 === 0) arc.push([-0.25 + R() * 0.2, 0.02, z, 0.95 + R() * 0.55, R() * 6]); else shr.push([0 + R() * 0.3, 0.22, z, 0.36 + R() * 0.22, R() * 6]); }
  left.add(scatter(areca(3), leaf, arc), scatter(bush(4, 420, 0.12), leaf, shr));
  const up = glow('#ffd9a0', 1.1, 0); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: washTexture() })); s.position.set(-0.76, 1.1, 5 - i * 3.6); s.userData.wash = 1; left.add(s); } void up;

  // --- far end: low wall, trees, palms
  const wall = new THREE.Group(); far.add(wall); box(wall, stone, 40, 1.5, 0.35, 3, 0.75, 0); box(wall, plain('#6b6d6c', 0.7), 40, 0.08, 0.5, 3, 1.53, 0);
  for (let i = 0; i < 22; i++) beds.push([-13 + i * 1.35 + R() * 0.5, 0.25, 0.75 + R() * 0.3, 0.42 + R() * 0.3, R() * 6]);
  wall.add(scatter(bush(9, 420, 0.12, '#2c5123', '#86a544'), leaf, beds));
  const trees: typeof beds = []; for (let i = 0; i < 17; i++) trees.push([-27 + i * 3.6 + R() * 2, 2.6 + R() * 1.2, -5.5 - R() * 5, 2.7 + R() * 1.6, R() * 6]);
  const woods = scatter(bush(12, 2100, 0.05, '#28461f', '#5f8436', 0.95), leaf, trees); wall.add(woods);
  wall.add(scatter(palm(7.6, 21), leaf, [[-10.5, 0, -3.2, 1.05, 0.4], [-3.4, 0, -4.4, 0.96, 2.2]]), scatter(palm(6.2, 44), leaf, [[-13.8, 0, 1.6, 1, 1.4], [3.2, 0, -5.8, 1.15, 4.1], [-7.2, 0, -6.8, 1.2, 3.1]]));

  // --- for a pool with a vanishing edge: the ground falls away into tea fields
  const slope = new THREE.Group(); far.add(slope);
  // --- hills: three ridges fading into the haze
  const hillM = (c: string, haze: number) => { const m = new THREE.ShaderMaterial({ fog: false, uniforms: { c: { value: new THREE.Color(c) }, sky: { value: new THREE.Color() }, haze: { value: haze }, lit: { value: 1 } }, vertexShader: 'varying vec3 p; varying vec3 n; void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p; varying vec3 n; uniform vec3 c,sky; uniform float haze,lit; float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);} float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float t=ns(p.xy*.55)*.5+ns(p.xy*1.7)*.35+ns(p.xy*5.)*.25; float rows=smoothstep(.35,.6,ns(p.xy*.07+3.))*(.5+.5*sin((p.y+ns(p.xy*.12)*5.)*5.)); float d=.55+.6*t+.25*n.x+rows*.16; vec3 k=c*d*lit; k=mix(k,sky,clamp(haze+(1.-smoothstep(-20.,8.,p.y))*.2,0.,.96)); gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); return m; };
  const hills: THREE.ShaderMaterial[] = [];
  for (const [dist, hgt, wid, seed, colr, haze] of [[190, 34, 520, 3.1, '#35563c', 0.76], [120, 15, 380, 8.4, '#345c36', 0.55], [66, 1.5, 240, 1.7, '#33592c', 0.3]] as const) {
    const g = new THREE.PlaneGeometry(wid, 1, 160, 10), p = g.attributes.position!;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = p.getY(i) + 0.5, q = x / wid * 9 + seed, top = hgt * (0.45 + 0.28 * Math.sin(q) + 0.17 * Math.sin(q * 2.3 + 1) + 0.07 * Math.sin(q * 5.1) + 0.03 * Math.sin(q * 13)); p.setY(i, -34 + (top + 34) * k); p.setZ(i, -k * hgt * 1.3 + Math.sin(q * 4 + k * 3) * hgt * 0.12); }
    g.computeVertexNormals(); const m = hillM(colr, haze); hills.push(m); const mesh = new THREE.Mesh(g, m); mesh.position.z = -dist; view.add(mesh);
  }

  { const g = new THREE.PlaneGeometry(260, 90, 110, 50).rotateX(-Math.PI / 2), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), d = 45 - p.getZ(i) ; p.setY(i, -4.2 - d * 0.42 - Math.pow(d / 90, 2) * 6 + (Math.sin(x * 0.09 + d * 0.05) * 1.7 + Math.sin(x * 0.031 + 1.4) * 4 + Math.sin(d * 0.16 + x * 0.05) * 0.8) * Math.min(1, d / 14)); } g.computeVertexNormals();
    const m = hillM('#4a7036', 0.08); m.uniforms.tea = { value: 1 }; m.fragmentShader = m.fragmentShader.replace('float rows=', 'float ln=sin((p.z*1.0+ns(p.xz*.13)*7.+sin(p.x*.11)*2.)*2.1); float rows=.0*').replace('float d=.55+.6*t+.25*n.x+rows*.16;', 'float d=.3+.75*smoothstep(-.8,.35,ln)*(.55+.7*ns(p.xz*4.))+.35*n.x+.3*(ns(p.xz*.2)-.5);').replace('clamp(haze+(1.-smoothstep(-6.,14.,p.y))*.28,0.,.96)', 'clamp(.04+smoothstep(20.,-45.,p.z)*.55,0.,.96)'); hills.push(m); const mesh = new THREE.Mesh(g, m); mesh.position.z = -42; slope.add(mesh);
    slope.add(scatter(bush(31, 700, 0.09, '#1d3818', '#6a8f38', 0.95), leaf, [[-15, -3.6, -9, 2.6, 0], [-21, -4.2, -14, 3.2, 1]]));
    // the tops of trees growing on the slope below, so the water seems to end in the leaves
    const tops: typeof beds = []; for (let i = 0; i < 46; i++) { const row = i % 4, d = 5 + row * 7 + R() * 5, s = 2.3 + R() * 1.9; tops.push([-30 + (i / 45) * 66 + R() * 5, -1.5 - s * 0.75 - row * 0.75 - R() * 1.3, -d, s, R() * 6]); } slope.add(scatter(bush(17, 1000, 0.075, '#28461f', '#6a9140', 0.95), leaf, tops), scatter(palm(6.2, 44), leaf, [[-11, -4.6, -9, 1, 1], [7.5, -4.2, -12, 1.05, 3], [15, -5, -18, 1.1, 5]])); }
  // --- sky
  const day = tex('sky_day'), dusk = tex('sky_dusk'); for (const t of [day, dusk]) { t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: day }, b: { value: dusk }, k: { value: 0 }, dim: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d; uniform sampler2D a,b; uniform float k,dim; vec2 at(vec3 q,float turn){ return vec2(fract(atan(q.z,q.x)/6.28318+.5+turn),1.-min(acos(clamp(q.y,-1.,1.))/3.14159*2048./1100.,.995)); }
      vec3 grab(sampler2D t,vec3 q,float turn){ vec2 u=at(q,turn); return textureLod(t,u,0.).rgb; }
      void main(){ vec3 q=normalize(d); q.y=max(q.y,-.03); vec3 A=grab(a,q,.05); A=A*A*1.15+A*.45; vec3 B=grab(b,q,.36); B=B*B*1.5+B*.42; B*=mix(vec3(.62,.66,.92),vec3(1.05,.9,.86),smoothstep(.5,.0,q.y)); gl_FragColor=vec4(mix(A,B,k)*dim,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 40, 24), skyM); sky.frustumCulled = false; sky.renderOrder = -1; root.add(sky);
  void pending;
  return { root, house, left, far, wall, slope, view, lamps, hills, skyM, sky, leaf, timber, stone, white, dark };
}
let wash: THREE.Texture | undefined;
function washTexture() {
  if (wash) return wash; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 60, 2, 32, 40, 32); g.addColorStop(0, 'rgba(255,205,140,.9)'); g.addColorStop(0.4, 'rgba(255,190,120,.3)'); g.addColorStop(1, 'rgba(255,180,110,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); wash = new THREE.CanvasTexture(c); wash.colorSpace = THREE.SRGBColorSpace; return wash;
}
