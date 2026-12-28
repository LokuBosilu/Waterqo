import * as THREE from 'three';
import { FT, shallow, type Design } from '../../shared/pool';
import { Basin, S, TILE_LOOK } from './basin';
import { makeGarden, time } from './garden';
import { box, BOX, G, pending, plain, rng, surface, tex } from './mats';
import { causticTexture, Ripples, waveTexture } from './sim';

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export interface Tag { id: 'l' | 'w' | 'deep'; x: number; y: number; on: boolean }
/** One place the camera stands: position, what it looks at, how far the pool is built, how late it is. */
interface Shot { p: THREE.Vector3; t: THREE.Vector3; build: number; night: number; fov: number; x?: number; y?: number }
/** The part of the screen that no card covers, as shares of the width and height */
export interface Room { l: number; t: number; r: number; b: number }
/** Phones and upright tablets: where the camera stands for each building step, as turn and height in degrees */
const PHONE_VIEW = [[-24, 36], [-20, 42], [-10, 46], [8, 45], [12, 42], [-16, 36], [-20, 15]] as const;

export class World {
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(45, 1, 0.1, 900);
  private garden = makeGarden(); private pool = new Basin(); private spa = new Basin(true); private ripples: Ripples;
  private sun = new THREE.DirectionalLight('#fff', 3); private hemi = new THREE.HemisphereLight('#bcd9f0', '#6b6a4c', 1); private glow = new THREE.PointLight('#7fe9ff', 0, 16, 1.6); private room = new THREE.PointLight('#ffbe7a', 0, 14, 1.5);
  private reflRT: THREE.WebGLRenderTarget; private reflCam = new THREE.PerspectiveCamera(); private env = new Map<number, THREE.Texture>(); private pmrem: THREE.PMREMGenerator;
  private rig = new THREE.Group(); private p: Record<string, THREE.Object3D> = {}; private bars!: THREE.InstancedMesh; private barList: { a: THREE.Vector3; b: THREE.Vector3; o: number; r: number }[] = [];
  private fly!: THREE.InstancedMesh; private flyU = { uP: { value: 0 }, uC: { value: new THREE.Color() }, uL: { value: new THREE.Color() } };
  private ringM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, emissive: '#4fb9c6', emissiveIntensity: 0 }); private ring = new THREE.Group(); private ringV = V(); private ringOn = false;
  /** size being shown right now, easing towards the design */
  private now = { hw: 2.286, hl: 4.572, ds: 1.067, dd: 1.524, raise: 0, inf: 0, level: 0, spa: 0 }; private want = { ...this.now };
  private design!: Design; private kind = ''; private timeline = 0; private cur = { build: 6, night: 1 }; private orbit = { a: 0.5, e: 0.42, d: 1, ta: 0.5, te: 0.42, td: 1 }; private eveningD = 0.0; private evening = 0; private lift = 0; private side = 0; private space: Room | null = null; private probe = new THREE.PerspectiveCamera(); private closing = false;
  private free = 0; private mouse = new THREE.Vector2(); private look = new THREE.Vector2(); private lastHit = V(0, 0, 99); private ray = new THREE.Raycaster();
  private running = false; private raf = 0; private last = 0; private scale: number; private slow = 0; private fast = 0; private frame = 0; private w = 1; private h = 1; private dirty = true; private barsAt = -1;
  onTags?: (t: Tag[]) => void; onFrame?: (ms: number) => void; ready: Promise<void>; calm: boolean; fps = 60;

  constructor(private canvas: HTMLCanvasElement, o: { calm: boolean; small: boolean }) {
    this.calm = o.calm; this.scale = o.small ? 1.25 : 1;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.86; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    this.ripples = new Ripples(this.r); this.pmrem = new THREE.PMREMGenerator(this.r);
    S.uCaustic!.value = causticTexture(this.r); S.uWaves!.value = waveTexture(); S.uSoil!.value = tex('soil'); S.uConc!.value = tex('concrete');
    this.reflRT = new THREE.WebGLRenderTarget(512, 384, { type: THREE.HalfFloatType, samples: 0 }); S.uRefl!.value = this.reflRT.texture;
    const s = this.sun; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.05; const c = s.shadow.camera; c.left = -17; c.right = 17; c.top = 16; c.bottom = -16; c.near = 1; c.far = 70;
    this.scene.add(this.garden.root, this.rig, s, s.target, this.hemi, this.glow, this.room);
    this.buildPool(); this.ready = Promise.all(pending).then(() => {});
  }

  // ---------------------------------------------------------------- building the parts once; layout() then places them
  private buildPool() {
    const R = this.rig, P = this.p; R.add(this.pool.group, this.spa.group);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(90, 70, 1, 1).rotateX(-Math.PI / 2), surface('grass', { scale: 2.6, cut: 'lawn', tint: '#a9dc86', rough: 1 })); lawn.position.set(4, -0.03, 4); lawn.receiveShadow = true; this.garden.root.add(lawn); P.lawn = lawn;
    const mk = (k: string, m: THREE.Material, cast = true, into: THREE.Object3D = R) => (P[k] = box(into, m, 1, 1, 1, 0, 0, 0, cast));
    const paving = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), surface('slab', { scale: 2.6, cut: 'pave', tint: new THREE.Color(1.55,1.45,1.28), rough: 0.8 })); paving.receiveShadow = true; P.pave = paving; this.garden.root.add(paving);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), surface('wood', { scale: 1.9, cut: 'pave', tint: new THREE.Color(1.5,1.02,.68), rough: 0.62, turn: true })); deck.receiveShadow = true; P.deck = deck; this.garden.root.add(deck);
    // pit in red earth
    const soil = surface('soil', { scale: 1.8, tint: new THREE.Color(1.9,1.65,1.3) }); const pit = new THREE.Group(); R.add(pit); P.pit = pit; soil.side = THREE.BackSide; box(pit, soil, 1, 1, 1, 0, -0.5, 0, false).castShadow = false;
    const heapM = surface('soil', { scale: 1.5, tint: new THREE.Color(1.9,1.65,1.3) }), hg = new THREE.SphereGeometry(1, 40, 16, 0, 6.2832, 0, 1.5708), hp = hg.attributes.position!; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), k = 1 + 0.12 * Math.sin(x * 7 + z * 4) + 0.08 * Math.sin(z * 13); hp.setY(i, Math.pow(Math.max(0, hp.getY(i)), 1.8) * k + 0.05 * Math.sin(x * 19) * Math.sin(z * 17)); hp.setX(i, x * (1 + 0.1 * Math.sin(z * 5))); } hg.computeVertexNormals();
    const heap = new THREE.Mesh(hg, heapM); heap.castShadow = heap.receiveShadow = true; this.garden.root.add(heap); P.heap = heap;
    // edges: dark grating channel and pale coping
    const granite = surface('granite', { scale: 1.2, tint: '#7d858b', rough: 0.55 }), grate = plain('#1f2427', 0.5), cope = surface('concrete', { scale: 1.6, tint: new THREE.Color(1.35,1.3,1.2), rough: 0.7 }), slat = this.slats(granite, grate);
    for (const s of ['l', 'r', 'f', 'n']) { mk('g_' + s, slat[s === 'l' || s === 'r' ? 0 : 1]!, false); mk('c_' + s, cope); mk('o_' + s, granite); mk('k_' + s, this.garden.stone); }
    // raised pool steps
    for (let i = 0; i < 4; i++) mk('s' + i, granite);
    // water blade wall
    const blade = new THREE.Group(); R.add(blade); P.blade = blade; box(blade, surface('stone', { scale: 1.1, tint: new THREE.Color(1.3,1.6,2.0), rough: 0.9 }), 0.34, 1.75, 2.1, 0, 0.87, 0); box(blade, granite, 0.42, 0.06, 2.2, 0, 1.77, 0); box(blade, plain('#cfd6d8', 0.25, 0.9), 0.3, 0.05, 1.5, 0.14, 1.32, 0);
    const N = 14, sg = new THREE.PlaneGeometry(1.42, 1, 1, N), sp = sg.attributes.position!; for (let i = 0; i < sp.count; i++) { const k = 0.5 - sp.getY(i); sp.setXYZ(i, 0.28 + 0.52 * Math.sqrt(k), 1.31 - 1.33 * k, sp.getX(i) * (1 - k * 0.07)); }
    const sheet = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: S.uTime!, uWaves: S.uWaves!, uAmb: S.uAmb!, uSunCol: S.uSunCol!, uLightCol: S.uLightCol!, uLights: S.uLights! }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u; uniform float uTime,uLights; uniform sampler2D uWaves; uniform vec3 uAmb,uSunCol,uLightCol; void main(){ float k=1.-u.y; float a=texture2D(uWaves,vec2(u.x*2.3,sqrt(k+.02)*.55-uTime*.62)).r,b=texture2D(uWaves,vec2(u.x*5.1+.3,sqrt(k+.02)*.8-uTime*.8)).g; float s=smoothstep(.44,.78,a*.6+b*.5); float e=smoothstep(0.,.05,u.x)*smoothstep(1.,.95,u.x); vec3 c=(uAmb*1.2+uSunCol*.4+uLightCol*uLights*.35)*vec3(.86,.97,1.); gl_FragColor=vec4(c,(.16+s*.62+k*k*.25)*e);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` })); blade.add(sheet); P.sheet = sheet;
    // spa surround
    const spa = new THREE.Group(); R.add(spa); P.spa = spa; for (const [k, w, d, x, z] of [['a', 0.3, 2.6, -1.15, 0], ['b', 0.3, 2.6, 1.15, 0], ['c', 2.0, 0.3, 0, -1.15], ['d', 2.0, 0.3, 0, 1.15]] as const) { void k; box(spa, granite, w, 0.5, d, x, 0.25, z); }
    this.spa.u.uHalf.value.set(1, 1); this.spa.u.uDeep.value.set(0.95, 0.96); this.spa.u.uLevel.value = -0.05; this.spa.u.uReflOn.value = 0; this.spa.u.uRipple.value = 1.6;
    // ladder rails
    const steel = plain('#dfe6e8', 0.14, 1), rail = new THREE.Group(); R.add(rail); P.rail = rail; for (const z of [-0.26, 0.26]) { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.42, 0, z), V(0.42, 0.55, z), V(0.3, 0.82, z), V(0.02, 0.84, z), V(-0.14, 0.6, z), V(-0.15, -0.5, z)]), 28, 0.022, 8), steel); m.castShadow = true; rail.add(m); }
    // steel bars, waste pipes
    this.bars = new THREE.InstancedMesh(BOX, plain('#7a4a35', 0.75, 0.35), 420); this.bars.frustumCulled = false; this.bars.count = 0; R.add(this.bars);
    const pvc = plain('#59636a', 0.5), pipes = new THREE.Group(); R.add(pipes); P.pipes = pipes; for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 10), pvc); c.castShadow = true; pipes.add(c); }
    // setting-out: pegs and string
    const marks = new THREE.Group(); R.add(marks); P.marks = marks; const peg = plain('#c89a62', 0.9), str = new THREE.MeshBasicMaterial({ color: '#03dada' }); for (let i = 0; i < 4; i++) box(marks, peg, 0.06, 0.75, 0.06, 0, 0.3, 0); for (let i = 0; i < 4; i++) box(marks, str, 1, 1, 1, 0, 0.5, 0, false);
    // tile sheets in the air
    this.fly = this.flying(); R.add(this.fly);
    // furniture
    const fur = new THREE.Group(); this.garden.root.add(fur); P.fur = fur; const teak = this.garden.timber, cush = plain('#f3f1ea', 1), aqua = plain('#19c9cf', 0.9);
    for (const z of [0, 1.25]) { const l = new THREE.Group(); l.position.set(0, 0, z); fur.add(l); box(l, teak, 1.9, 0.07, 0.68, 0, 0.3, 0); box(l, cush, 1.25, 0.1, 0.62, -0.32, 0.39, 0); const b = box(l, cush, 0.75, 0.1, 0.62, 0.62, 0.56, 0); b.rotation.z = 0.55; box(l, aqua, 0.06, 0.13, 0.63, -0.6, 0.39, 0); for (const x of [-0.85, 0.8]) for (const q of [-0.28, 0.28]) box(l, teak, 0.06, 0.3, 0.06, x, 0.15, q); }
    // the float
    const tor = new THREE.TorusGeometry(0.36, 0.135, 18, 48).rotateX(Math.PI / 2), tc = new Float32Array(tor.attributes.position!.count * 3), a = new THREE.Color('#03c3cb'), b = new THREE.Color('#ffffff'); for (let i = 0; i < tc.length / 3; i++) { const q = Math.atan2(tor.attributes.position!.getZ(i), tor.attributes.position!.getX(i)); (Math.floor(((q + Math.PI) / (Math.PI * 2)) * 10 + 0.001) % 2 ? a : b).toArray(tc, i * 3); }
    tor.setAttribute('color', new THREE.BufferAttribute(tc, 3)); const tm = new THREE.Mesh(tor, this.ringM); tm.castShadow = false; this.ring.add(tm); this.ring.position.set(-0.6, 0.05, 1.1); R.add(this.ring);
  }
  /** Grating with real slots, drawn as a pattern along x or z. */
  private slats(_g: THREE.Material, base: THREE.MeshStandardMaterial) {
    return ['z', 'x'].map((ax) => { const m = base.clone(); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWw=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWw;').replace('#include <color_fragment>', `#include <color_fragment>\nfloat q=abs(fract(vWw.${ax}/.05)-.5)*2.; float aa=fwidth(vWw.${ax}/.05)*2.; float sl=mix(smoothstep(.42-aa,.42+aa,q),.62,smoothstep(.35,1.4,aa)); diffuseColor.rgb=mix(vec3(.006),vec3(.13,.145,.155),sl);`); }; m.customProgramCacheKey = () => 'sl' + ax; return m; });
  }
  private flying() {
    const n = 300, g = new THREE.InstancedBufferGeometry(); const b = new THREE.BoxGeometry(0.3, 0.012, 0.3); g.index = b.index; g.setAttribute('position', b.attributes.position!); g.setAttribute('normal', b.attributes.normal!);
    const r = rng(3), a = new Float32Array(n * 4), s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a.set([r() * 2 - 1, r() * 2 - 1, i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2, r()], i * 4); s.set([r(), r(), r(), r()], i * 4); }
    g.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.flyU, uHalf: this.pool.u.uHalf, uDeep: this.pool.u.uDeep, uSun: S.uSun!, uA: S.uTA!, uB: S.uTB! }, vertexShader: `attribute vec4 a,s; uniform float uP; uniform vec2 uHalf,uDeep; uniform vec3 uSun,uA,uB,uC,uL; varying vec3 c; varying vec2 q; mat2 r2(float t){return mat2(cos(t),-sin(t),sin(t),cos(t));}
      void main(){ vec3 to; vec3 p=position; q=position.xz; float order; if(a.z<.5){ to=vec3(a.x*uHalf.x,0.,a.y*uHalf.y); to.y=-mix(uDeep.y,uDeep.x,(to.z+uHalf.y)/(2.*uHalf.y)); order=.55+.13*a.y+s.x*.3; } else { float y=-a.w*uDeep.x; if(a.z<1.5){ to=vec3(sign(a.x)*uHalf.x,y,a.y*uHalf.y); p=p.yxz; } else { to=vec3(a.x*uHalf.x,y,sign(a.y)*uHalf.y); p=p.xzy; } order=.12+.32*(1.+y/uDeep.y)+s.x*.3; }
        float t=clamp((uP*1.12-order+.24)/.24,0.,1.); float e=1.-pow(1.-t,2.2); vec3 from=vec3(to.x*.8+(s.y-.5)*3.,3.4+s.z*2.6,to.z*.85+(s.w-.5)*3.); vec3 n=normal; float w=(1.-e)*(4.+s.y*7.); p.xy=r2(w)*p.xy; p.yz=r2(w*.7)*p.yz; n.xy=r2(w)*n.xy; n.yz=r2(w*.7)*n.yz;
        float k=step(.001,t)*step(t,.999)*smoothstep(0.,.12,t); vec3 pos=mix(from,to,e)+p*k; pos.y+=sin(e*3.14)*.4*s.w; float l=abs(dot(n,uSun)); c=mix(uA,uB,s.z)*(uL+uC*l); gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.); }`,
      fragmentShader: `varying vec3 c; varying vec2 q; void main(){ vec2 f=abs(fract(q/.05)-.5); gl_FragColor=vec4(mix(c,vec3(.7,.8,.85)*length(c)*.7,step(.44,max(f.x,f.y))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    const mesh = new THREE.Mesh(g, m) as unknown as THREE.InstancedMesh; mesh.frustumCulled = false; return mesh;
  }

  // ---------------------------------------------------------------- the design
  setDesign(d: Design, jump = false) {
    this.design = d; const w = this.want; w.hw = (d.w * FT) / 2; w.hl = (d.l * FT) / 2; w.dd = d.deep * FT; w.ds = shallow(d) * FT; w.raise = d.kind === 'raised' ? 0.95 : 0; w.inf = d.kind === 'infinity' ? 1 : 0; w.spa = d.jacuzzi ? 1 : 0; w.level = d.kind === 'skimmer' || d.kind === 'plunge' ? -0.12 : 0;
    if (this.kind !== d.kind) { this.kind = d.kind; if (d.kind === 'infinity') { this.orbit.te = 0.2; this.orbit.ta = 0.28; } else if (this.orbit.te < 0.3) { this.orbit.te = 0.42; this.orbit.ta = 0.5; } }
    const [a, b, c, g, cell, vary] = TILE_LOOK[d.tile]; (S.uTA!.value as THREE.Color).set(a); (S.uTB!.value as THREE.Color).set(b); (S.uTC!.value as THREE.Color).set(c); (S.uGrout!.value as THREE.Color).set(g); S.uCell!.value = cell; S.uVar!.value = vary;
    if (jump) Object.assign(this.now, w); this.dirty = true; this.barsAt = -1; if (!jump && !this.calm) { this.ripples.drop(0, 0, 0.5, 0.05); } this.wake();
  }
  private layout() {
    const n = this.now, P = this.p, d = this.design, b = this.cur.build, { hw, hl } = n, open = b > 0.02, edge = 0.36;
    const steel = sm(0.95, 1.95, b), conc = sm(2.0, 2.95, b), tile = cl((b - 3) / 0.95), fill = sm(4.0, 5.0, b), sur = sm(3.7, 4.5, b), dig = sm(0.12, 1, b);
    const over = d.kind === 'overflow' || d.kind === 'infinity' || d.kind === 'raised'; const set = (o: THREE.Object3D, w: number, h: number, dd: number, x: number, y: number, z: number, on = true) => { o.visible = on && w > 0.001 && h > 0.001; o.scale.set(w, h, dd); o.position.set(x, y, z); };
    const rise = n.raise * sm(2.0, 2.95, b); this.rig.position.y = 0;
    this.pool.group.position.y = rise; const u = this.pool.u; u.uHalf.value.set(hw, hl); u.uDeep.value.set(n.ds, n.dd); u.uConcrete.value = conc; u.uTileP.value = tile; u.uLip.value = over ? 0.1 * fill : 0;
    this.pool.shell.visible = conc > 0; this.pool.water.visible = fill > 0.004; u.uLevel.value = fill >= 0.999 ? n.level : -n.dd + (n.dd + n.level) * fill; if (over && fill > 0.98) u.uLevel.value = 0.012;
    const stairs = d.l >= 16 && d.w >= 10 ? 1 : 0, sw = Math.min(hw * 0.9, 1.7); u.uSteps.value = stairs; for (let i = 0; i < 3; i++) u.uStep.value[i]!.set(hl - 0.36 * (3 - i), -hw + sw, -n.ds * (0.75 - i * 0.25) + 0.02, 0);
    u.uStars.value = d.stars && b > 5 ? 1 : 0; this.fly.visible = tile > 0.001 && tile < 0.999; this.flyU.uP.value = tile; this.fly.position.y = rise;
    // ground cut-out and earth
    const out = d.kind === 'raised' ? edge : 0.3; G.uHole.value.set(hw + out, hl + out, open ? 1 : 0, 0); G.uPave.value.z = sur;
    P.pit!.visible = open && conc < 0.999 || (open && sur < 1); const depth = Math.max(0.02, (n.dd + 0.25 - n.raise) * dig); P.pit!.scale.set((hw + out) * 2, depth, (hl + out) * 2);
    const heap = dig * (1 - sm(2.2, 3.2, b)); P.heap!.visible = heap > 0.01; P.heap!.scale.set(1.7, 1.75 * heap, 2.3 * Math.min(1, hl / 4 + 0.3)); P.heap!.position.set(-hw - 2.6, -0.05, -hl * 0.35);
    const mk = 1 - sm(0.45, 0.9, b); P.marks!.visible = mk > 0.01; P.marks!.children.forEach((c, i) => { const x = hw + 0.15, z = hl + 0.15; if (i < 4) c.position.set(i % 2 ? x : -x, 0.3 * mk - 0.35 * (1 - mk), i < 2 ? z : -z); else { const s = i - 4; c.scale.set(s < 2 ? x * 2 : 0.014, 0.014, s < 2 ? 0.014 : z * 2); c.position.set(s < 2 ? 0 : s === 2 ? x : -x, 0.5, s === 0 ? z : s === 1 ? -z : 0); c.visible = mk > 0.6; } });
    // edges
    const y = rise, ed = sur > 0.35, lip = 0.1, farOn = n.inf < 0.5; const sides: Record<string, [number, number, number, number]> = { l: [-1, 0, edge, hl * 2 + edge * 2], r: [1, 0, edge, hl * 2 + edge * 2], f: [0, -1, hw * 2, edge], n: [0, 1, hw * 2, edge] };
    for (const k in sides) { const [sx, sz, w0, d0] = sides[k]!, far = k === 'f' && !farOn, cx = sx * (hw + (over ? lip + (edge - lip) / 2 : edge / 2)), cz = sz * (hl + (over ? lip + (edge - lip) / 2 : edge / 2));
      set(P['g_' + k]!, sx ? edge - lip : w0 + lip * 2, 0.05, sz ? edge - lip : d0, cx, y - 0.018, cz, over && ed && !far);
      set(P['c_' + k]!, w0, 0.06, d0, sx * (hw + edge / 2), y + 0.005, sz * (hl + edge / 2), !over && ed);
      set(P['o_' + k]!, sx ? 0.34 : w0 + (edge + 0.34) * 2, 0.05, sz ? 0.34 : d0 + edge * 0 + (sx ? 0 : 0), sx * (hw + edge + 0.17), y - 0.012, sz * (hl + edge + 0.17), over && ed && !far && n.raise < 0.02);
      const kw = n.raise > 0.02; set(P['k_' + k]!, sx ? edge : w0 + 0, Math.max(0.001, rise + 0.02 - 0.03), sz ? edge : d0, sx * (hw + edge / 2), (rise - 0.03) / 2, sz * (hl + edge / 2), kw && conc > 0.5 && rise > 0.05); }
    for (let i = 0; i < 4; i++) { const h = (n.raise / 4) * (i + 1); set(P['s' + i]!, 1.7, Math.max(0.001, h), 0.34, -hw * 0.35, h / 2, hl + edge + 0.34 * (3.5 - i), n.raise > 0.5 && ed); }
    if (n.inf > 0.5) { set(P.k_f!, hw * 2 + edge * 2, 2.6, 0.2, 0, -1.33, -hl - 0.2, conc > 0.5); }
    // surroundings follow the pool
    const g = this.garden, rx = hw + edge + 1.95; g.house.position.x = rx; g.left.position.x = -hw - 3.1 - n.spa * 1.7; g.far.position.z = -Math.max(hl, 3.4) - 3.4; g.wall.visible = n.inf < 0.5; g.slope.visible = !g.wall.visible; g.view.position.y = -n.inf * 1.5;
    const pave = P.pave!, zN = hl + edge + 1.9, zF = -hl - edge - (n.inf > 0.5 ? 0 : 1.1), xl = -hw - edge - 1.15; pave.position.set((xl + rx) / 2, 0, (zN + zF) / 2); pave.scale.set(rx - xl, 1, zN - zF);
    const deck = P.deck!; deck.position.set((hw + edge + 0.0 + rx + 0.2) / 2, 0.012, (zN + zF) / 2); deck.scale.set(rx + 0.2 - hw - edge, 1, zN - zF); deck.visible = pave.visible = sur > 0.001;
    const lawn = P.lawn!; lawn.position.z = n.inf > 0.5 ? -hl - 0.32 + 35 : 4;
    P.fur!.position.set(-hw - edge - 0.0 - 0.95, 0.0, Math.min(hl - 1.9, 1.4)); P.fur!.visible = sur > 0.97 && n.raise < 0.4; P.fur!.scale.setScalar(1);
    P.rail!.position.set(hw + 0.12, y + 0.02, hl * 0.62); P.rail!.visible = sur > 0.97 && d.kind !== 'plunge' && d.kind !== 'infinity';
    const spaOn = d.jacuzzi && sur > 0.8; P.spa!.visible = spaOn; const sx = -hw - edge - 1.35, sz = hl - 1.2; P.spa!.position.set(sx, y, sz); if (d.jacuzzi) { P.fur!.position.z = Math.min(-hl + 1.6, sz - 3.9); if (sz - 3.9 < -hl - 0.4) P.fur!.visible = false; } if (d.blade && Math.abs(P.fur!.position.z + 0.6 - this.bladeZ()) < 2.2) P.fur!.visible = false;
    this.spa.group.position.set(sx, y + 0.5, sz); this.spa.shell.visible = this.spa.water.visible = spaOn; const su = this.spa.u; su.uTileP.value = 1; su.uConcrete.value = 1;
    P.blade!.visible = d.blade && sur > 0.8; P.blade!.position.set(-hw - edge - 0.02 + 0.0, y, this.bladeZ()); (P.sheet as THREE.Mesh).visible = fill > 0.99; u.uFoam.value.set(-hw + 0.42, this.bladeZ(), 0.72, d.blade && fill > 0.99 ? 1 : 0);
    this.ring.visible = this.ringOn = fill > 0.97 && d.w >= 8 && d.l >= 12;
    if (steel !== this.barsAt) { this.placeBars(steel); this.barsAt = steel; } this.bars.visible = steel > 0 && conc < 0.999; P.pipes!.visible = steel > 0.05 && conc < 0.999; this.placePipes(steel);
  }
  private bladeZ() { return this.design.jacuzzi ? Math.max(-this.now.hl + 1.3, -this.now.hl * 0.45) : -this.now.hl * 0.3; }
  private placeBars(k: number) {
    const { hw, hl, dd, ds } = this.now, L = this.barList; L.length = 0; const gap = Math.max(0.34, (hl + hw) / 24), fy = (z: number) => -(dd + (ds - dd) * ((z + hl) / (2 * hl))) - 0.06, X = hw + 0.12, Z = hl + 0.12; const add = (a: THREE.Vector3, b: THREE.Vector3, o: number) => L.push({ a, b, o, r: 0.02 });
    for (let x = -X; x <= X + 0.01; x += gap) { add(V(x, fy(-Z), -Z), V(x, fy(Z), Z), 0.0 + ((x + X) / (2 * X)) * 0.3); for (const z of [-Z, Z]) add(V(x, fy(z), z), V(x, 0.08, z), 0.5 + ((x + X) / (2 * X)) * 0.25); }
    for (let z = -Z; z <= Z + 0.01; z += gap) { add(V(-X, fy(z) + 0.03, z), V(X, fy(z) + 0.03, z), 0.12 + ((z + Z) / (2 * Z)) * 0.35); for (const x of [-X, X]) add(V(x, fy(z), z), V(x, 0.08, z), 0.5 + ((z + Z) / (2 * Z)) * 0.25); }
    for (let i = 0; i < 4; i++) { const y = -0.08 - i * 0.34; if (y < -ds) break; for (const s of [-1, 1]) { add(V(s * X, y, -Z), V(s * X, y, Z), 0.72 + i * 0.03); add(V(-X, y, s * Z), V(X, y, s * Z), 0.72 + i * 0.03); } }
    const o = new THREE.Object3D(), dir = V(); let n = 0; for (const { a, b, o: at, r } of L) { const t = sm(0, 0.18, k - at * 0.95); if (t <= 0 || n >= 420) continue; dir.subVectors(b, a); const len = dir.length() * t; o.position.copy(a).addScaledVector(dir.normalize(), len / 2); o.quaternion.setFromUnitVectors(V(0, 0, 1), dir); o.scale.set(r, r, len); o.updateMatrix(); this.bars.setMatrixAt(n++, o.matrix); }
    this.bars.count = n; this.bars.instanceMatrix.needsUpdate = true;
  }
  private placePipes(k: number) {
    const { hw, hl, dd, ds } = this.now, c = this.p.pipes!.children, y = -(dd + ds) / 2 + 0.1; const lay = (i: number, a: THREE.Vector3, b: THREE.Vector3, at: number) => { const t = sm(at, at + 0.2, k), m = c[i]!; m.visible = t > 0.01; const d = b.clone().sub(a), l = d.length() * t; m.position.copy(a).addScaledVector(d.normalize(), l / 2); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); m.scale.set(1, l, 1); };
    lay(0, V(0, y, -hl * 0.5), V(0, y, hl * 0.5), 0.35); lay(1, V(-hw, y, 0), V(0, y, 0), 0.45); lay(2, V(-hw - 0.05, y, 0), V(-hw - 0.05, 0.35, 0), 0.55); lay(3, V(hw + 0.02, y + 0.1, -hl * 0.5), V(hw + 0.02, 0.3, -hl * 0.5), 0.6); lay(4, V(hw + 0.02, y + 0.1, hl * 0.4), V(hw + 0.02, 0.3, hl * 0.4), 0.66); lay(5, V(0, y - 0.02, -hl * 0.5), V(hw, y + 0.1, -hl * 0.5), 0.5); lay(6, V(0, y - 0.02, hl * 0.4), V(hw, y + 0.1, hl * 0.4), 0.55);
  }

  // ---------------------------------------------------------------- camera
  /** 0 opening view, 1 to 7 the build, 8 design your own */
  private shots(): Shot[] {
    const { hw, hl, raise, dd } = this.now, asp = this.w / this.h, tall = asp < 0.85, far = tall ? 1.25 : 1; const s = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, build: number, night: number, fov = 45): Shot => ({ p: V(px, py + raise * 0.8, pz), t: V(tx, ty + raise * 0.8, tz), build, night, fov: tall ? Math.min(66, fov * 1.32) : fov });
    const all = [
      s(-hw * 0.72, 1.32, hl + 3.3 * far, hw * (tall ? 0.35 : 0.42), tall ? 2.1 : 1.62, -hl, 6, 1, 50),
      s(-hw - 3.6, 5.6, hl + 6.6 * far, tall ? 0 : 1.0, 0.1, -0.6, 0, 0.0, 42),
      s(-hw - 1.6, 4.4, hl + 4.6 * far, tall ? 0 : 0.7, -0.6, -0.3, 1, 0, 45),
      s(-hw * 0.5, 2.5, hl + 3.2 * far, tall ? 0 : 0.6, -1.0, -hl * 0.3, 2, 0, 47),
      s(hw * 0.4, 2.9, hl + 3.4 * far, tall ? 0 : -0.35, -0.9, -hl * 0.25, 3, 0, 46),
      s(hw * 0.35, 1.5, hl + 1.2, -hw * 0.25, -dd * 0.55, -hl * 0.4, 4, 0.04, 56),
      s(-hw - 1.0, 2.6, hl + 3.8 * far, tall ? 0.2 : 1.3, 0.2, -hl * 0.45, 5, 0.12, 46),
      s(-hw * 1.3, 1.9, hl + 4.6 * far, hw * (tall ? 0.3 : 1.0), 0.8, -hl * 0.5, 6, 0.94, 47),
    ];
    const room = this.closing ? null : this.space; if (room) PHONE_VIEW.forEach(([turn, up], i) => this.fitPool(all[i + 1]!, room, turn, up)); return all;
  }
  /** Steps the camera back until the whole pool fits in the free part of the screen, then moves the picture there. */
  private fitPool(s: Shot, room: Room, turn: number, up: number) {
    const { hw, hl, raise } = this.now, c = this.probe, wide = (room.r - room.l) * this.w > (room.b - room.t) * this.h, a = THREE.MathUtils.degToRad(turn * (wide ? 1.5 : 1)), e = THREE.MathUtils.degToRad(wide ? up * 0.82 : up);
    const dir = V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), t = V(0, raise, 0), v = V(); c.fov = s.fov; c.aspect = this.w / this.h; c.updateProjectionMatrix(); let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    const look = (R: number) => { c.position.copy(t).addScaledVector(dir, R); c.lookAt(t); c.updateMatrixWorld(); x0 = y0 = 9; x1 = y1 = -9; for (const i of [-1, 1]) for (const j of [-1, 1]) { v.set(i * (hw + 0.35), raise, j * (hl + 0.35)).project(c); const x = (v.x + 1) / 2, y = (1 - v.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } };
    let near = hl + 1.5, far = 60; for (let i = 0; i < 14; i++) { const R = (near + far) / 2; look(R); if (x1 - x0 > (room.r - room.l) * 0.94 || y1 - y0 > (room.b - room.t) * 0.88) near = R; else far = R; } look(far);
    s.p.copy(c.position); s.t.copy(t); s.x = (x0 + x1 - room.l - room.r) / 2; s.y = (y0 + y1 - room.t - room.b) / 2;
  }
  /** Tells the world which part of the screen the building cards leave free. Null: a large screen, where the cards sit beside the pool. */
  setRoom(room: Room | null) { this.space = room; this.wake(); }
  private pose() {
    const S8 = this.shots(), t = this.timeline, n = S8.length - 1, i = Math.min(n - 1, Math.floor(t)), f = cl(t - i), e = f * f * (3 - 2 * f), A = S8[i]!, B = S8[i + 1]!; const p = A.p.clone().lerp(B.p, e), look = A.t.clone().lerp(B.t, e); if (i === 0) p.y += Math.sin(e * Math.PI) * 2.6;
    let build = A.build + (B.build - A.build) * (i === 0 ? sm(0.12, 0.9, f) : sm(0.08, 0.92, f)), night = A.night + (B.night - A.night) * sm(0.0, 0.8, f), fov = A.fov + (B.fov - A.fov) * e;
    const o = this.orbit, k = sm(n, n + 0.75, t); this.free = k;
    if (k > 0) {
      const { hw, hl, raise } = this.now, asp = this.w / this.h, wide = asp > 1.1, el = wide ? o.e : Math.min(1.25, o.e + 0.16), span = Math.abs(Math.cos(o.a)) * hw * 2 + Math.abs(Math.sin(o.a)) * hl * 2 + 2.2 + this.now.spa * 2, R = wide ? Math.max(hl * 1.45 + 3.2, hw * 2 + 5) * o.d * (1.12 + this.now.spa * 0.16) : Math.max(span / (0.768 * asp), hl * 2.2 + 6) * o.d, ce = Math.cos(el), q = V(-Math.sin(o.a) * ce * R, Math.sin(el) * R + raise, Math.cos(o.a) * ce * R), tgt = V(-this.now.spa * (wide ? 1.1 : 0.9), raise * 0.6 - 0.1, this.now.spa * 0.4); q.x += tgt.x; q.z += tgt.z;
      if (wide) { const right = V().crossVectors(tgt.clone().sub(q), V(0, 1, 0)).normalize(), off = R * (this.h <= 500 ? 0.29 : 0.2); // on a phone held sideways the controls cover half of the picture
        q.addScaledVector(right, off); tgt.addScaledVector(right, off); }
      p.lerp(q, k); look.lerp(tgt, k); fov += (42 - fov) * k; build = 6; night += (this.evening - night) * k;
    }
    this.cur.build = build; this.cur.night = night;
    if (!this.calm && k < 1) { const a = (1 - k) * 0.35; p.x += this.look.x * a; p.y += -this.look.y * a * 0.5; }
    // on a phone the controls cover the lower part, so the picture is moved into the free part above them
    const asp = this.w / this.h, mix = (a = 0, b = 0) => (a + (b - a) * e) * (1 - k), side = mix(A.x, B.x), lift = this.closing ? (asp > 1.1 ? 0.1 : asp > 0.62 ? 0.05 : 0.19) : mix(A.y, B.y) + (asp > 1.1 ? 0 : k * 0.25); this.cam.position.copy(p); this.cam.lookAt(look); if (Math.abs(this.cam.fov - fov) > 0.01 || lift !== this.lift || side !== this.side) { this.cam.fov = fov; this.lift = lift; this.side = side; if (lift || side) this.cam.setViewOffset(this.w, this.h, side * this.w, lift * this.h, this.w, this.h); else { this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); } }
  }
  private light() {
    const n = this.cur.night, night = sm(0.05, 0.95, n), c = this.garden; S.uNight!.value = G.uNight.value = night;
    const el = 0.98 - night * 0.8, az = 0.75 + night * 1.6; const dir = V(-Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize(); (S.uSun!.value as THREE.Vector3).copy(dir); this.sun.position.copy(dir).multiplyScalar(34); this.sun.color.set('#fff1dc').lerp(new THREE.Color('#ff9a62'), night); this.sun.intensity = 3.5 * (1 - night * 0.93);
    this.hemi.color.set('#cfe6f7').lerp(new THREE.Color('#7f88ac'), night); this.hemi.groundColor.set('#8a8660').lerp(new THREE.Color('#3a3346'), night); this.hemi.intensity = 0.85 - night * 0.42; this.scene.environmentIntensity = 0.75 - night * 0.35;
    (S.uSunCol!.value as THREE.Color).copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.3); (S.uAmb!.value as THREE.Color).set('#a9cde0').lerp(new THREE.Color('#38406f'), night).multiplyScalar(0.62 - night * 0.36);
    const on = this.design.light === 'off' ? 0 : sm(5.2, 6, this.cur.build) * sm(0.25, 0.85, n); const col = S.uLightCol!.value as THREE.Color; if (this.design.light === 'rgb') { const t = S.uTime!.value * 0.055; col.setHSL((0.5 + t) % 1, 0.85, 0.56); } else col.set('#a8f2ff'); S.uLights!.value = on * 1.75; this.glow.color.copy(col); this.glow.intensity = on * 9; this.glow.position.set(-this.now.hw * 0.4, this.now.raise + 0.5, 0); this.room.intensity = night * 16; this.room.position.set(this.now.hw + 2.6, 2.4, -1);
    this.ringM.emissiveIntensity = night * 0.42;
    for (const m of c.lamps) m.emissiveIntensity = m.userData.day + (m.userData.night - m.userData.day) * night; c.left.children.forEach((o) => { if (o.userData.wash) { ((o as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = night * 0.75; o.visible = night > 0.05; } });
    c.skyM.uniforms.k!.value = sm(0.1, 0.8, n); c.skyM.uniforms.dim!.value = 1 - night * 0.16; const hz = (S.uHorizon!.value as THREE.Color).set('#cfe2ee').lerp(new THREE.Color('#e0a68c'), night).multiplyScalar(0.95 - night * 0.25); (S.uZenith!.value as THREE.Color).set('#5f9ad0').lerp(new THREE.Color('#4a5590'), night).multiplyScalar(0.8 - night * 0.3);
    for (const h of c.hills) { h.uniforms.sky!.value.copy(hz).lerp(S.uZenith!.value as THREE.Color, 0.35 + night * 0.45); h.uniforms.lit!.value = 1.1 - night * 0.88; } (this.flyU.uC.value as THREE.Color).copy(S.uSunCol!.value as THREE.Color).multiplyScalar(1.1); (this.flyU.uL.value as THREE.Color).copy(S.uAmb!.value as THREE.Color);
    const q = Math.round(night * 3); let e = this.env.get(q); if (!e) { const s = new THREE.Scene(), m = c.skyM.clone(); m.uniforms.a!.value = c.skyM.uniforms.a!.value; m.uniforms.b!.value = c.skyM.uniforms.b!.value; m.uniforms.k!.value = q / 3; m.toneMapped = false; const k = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), m); s.add(k); e = this.pmrem.fromScene(s, 0.02).texture; this.env.set(q, e); } if (this.scene.environment !== e) this.scene.environment = e;
  }
  private reflect() {
    const level = this.pool.group.position.y + this.pool.u.uLevel.value, c = this.cam, m = this.reflCam; if (c.position.y < level + 0.02) return;
    const f = V(0, 0, -1).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion); m.position.set(c.position.x, 2 * level - c.position.y, c.position.z); f.y *= -1; up.y *= -1; m.up.copy(up); m.lookAt(m.position.clone().add(f)); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse); m.updateMatrixWorld();
    (S.uReflM!.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
    // only what stands above the water belongs in the mirror
    const pl = new THREE.Plane(V(0, 1, 0), -level).applyMatrix4(m.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = m.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]!) / e[0]!, (Math.sign(cp.y) + e[9]!) / e[5]!, -1, (1 + e[10]!) / e[14]!); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w;
    const hide = [this.pool.group, this.spa.group, this.p.lawn!, this.p.pave!, this.p.deck!, this.p.pit!, this.bars].filter((o) => o.visible); hide.forEach((o) => (o.visible = false)); this.r.setRenderTarget(this.reflRT); this.r.clear(); this.r.render(this.scene, m); this.r.setRenderTarget(null); hide.forEach((o) => (o.visible = true));
  }

  // ---------------------------------------------------------------- hands in the water
  private hit(nx: number, ny: number) { this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam); const y = this.pool.group.position.y + this.pool.u.uLevel.value, o = this.ray.ray.origin, d = this.ray.ray.direction; if (d.y > -0.01) return null; const p = o.clone().addScaledVector(d, (y - o.y) / d.y); return Math.abs(p.x) < this.now.hw && Math.abs(p.z) < this.now.hl ? p : null; }
  pointer(nx: number, ny: number, press = false) {
    this.mouse.set(nx, ny); if (this.cur.build < 4.9) return false; const p = this.hit(nx, ny); if (!p) { this.lastHit.z = 99; return false; }
    const v = p.clone().sub(this.lastHit), far = v.length(); if (press) this.ripples.drop(p.x, p.z, 0.32, -0.16); else if (far > 0.05 && far < 3) this.ripples.drop(p.x, p.z, 0.15, 0.028 + Math.min(0.03, far * 0.05));
    if (this.ringOn && far < 3) { const d = this.ring.position.clone().sub(p); d.y = 0; const l = d.length(); if (l < 0.8) this.ringV.addScaledVector(l < 0.05 ? V(1, 0, 0) : d.normalize(), press ? 1.6 : 0.35 + far * 1.2); }
    this.lastHit.copy(p); return true;
  }
  drag(dx: number, dy: number) { const o = this.orbit; o.ta = cl(o.ta + dx * 2.6, -0.45, 1.35); o.te = cl(o.te + dy * 1.6, 0.16, 1.2); this.wake(); }
  zoom(k: number) { this.orbit.td = cl(this.orbit.td * k, 0.6, 1.35); this.wake(); }
  setEvening(on: boolean) { this.eveningD = on ? 0.94 : 0.02; if (this.calm) this.evening = this.eveningD; this.wake(); }
  /** `closing` is the same evening view at the foot of the page, moved up to sit above the links. */
  setTimeline(t: number, closing = false) { if (t !== this.timeline || closing !== this.closing) { this.timeline = t; this.closing = closing; this.wake(); } }
  private float(dt: number) {
    const r = this.ring, v = this.ringV, { hw, hl } = this.now; if (!this.ringOn) return; v.multiplyScalar(Math.exp(-dt * 0.75)); const s = v.length(); if (s > 2.4) v.multiplyScalar(2.4 / s); r.position.addScaledVector(v, dt); const X = hw - 0.52, Z = hl - 0.52; for (const [a, m] of [['x', X], ['z', Z]] as const) if (Math.abs(r.position[a]) > m) { r.position[a] = Math.sign(r.position[a]) * m; v[a] *= -0.55; }
    const t = S.uTime!.value; r.position.y = this.pool.group.position.y + this.pool.u.uLevel.value + 0.05 + Math.sin(t * 1.3) * 0.008; r.rotation.set(Math.sin(t * 1.1) * 0.03 + v.z * 0.05, r.rotation.y + v.x * dt * 0.8 + dt * 0.03, Math.cos(t * 0.9) * 0.03 - v.x * 0.05); if (s > 0.12 && this.frame % 4 === 0) this.ripples.drop(r.position.x, r.position.z, 0.45, 0.012 * Math.min(1.5, s));
  }

  // ---------------------------------------------------------------- running
  resize(w: number, h: number) { this.w = w; this.h = h; this.cam.aspect = w / h; this.lift = -1; this.cam.updateProjectionMatrix(); this.fit(); }
  private fit() { const d = Math.min(window.devicePixelRatio || 1, 1.5) * this.scale, max = 1500; const k = Math.min(d, max / this.w); this.r.setPixelRatio(Math.max(0.5, k)); this.r.setSize(this.w, this.h, false); this.reflRT.setSize(Math.round(this.w * 0.42), Math.round(this.h * 0.42)); this.wake(); }
  private wake() { if (this.running && !this.raf) this.raf = requestAnimationFrame(this.tick); }
  play(on: boolean) { if (on === this.running) return; this.running = on; if (on) { this.last = 0; this.wake(); } else { cancelAnimationFrame(this.raf); this.raf = 0; } }
  private tick = (ms: number) => {
    this.raf = this.running ? requestAnimationFrame(this.tick) : 0; const raw = this.last ? ms - this.last : 16.7; this.last = ms; const dt = Math.min(0.05, raw / 1000); this.frame++; this.fps += (1000 / Math.max(1, raw) - this.fps) * 0.05; this.onFrame?.(raw); this.adapt(raw); this.step(dt); this.render();
  };
  private adapt(raw: number) { if (raw > 200) return; if (raw > 24) { this.slow++; this.fast = Math.max(0, this.fast - 2); } else { this.slow = Math.max(0, this.slow - 0.5); if (raw < 17.6) this.fast++; } if (this.slow > 32 && this.scale > 0.6) { this.scale *= 0.87; this.slow = this.fast = 0; this.fit(); } else if (this.fast > 900 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.08); this.fast = 0; this.fit(); } }
  private step(dt: number) {
    const k = this.calm ? 1 : 1 - Math.exp(-dt * 5), n = this.now as Record<string, number>, w = this.want as Record<string, number>; let moving = false; for (const a in n) { const d = w[a]! - n[a]!; if (Math.abs(d) > 1e-4) { n[a] = Math.abs(d) < 0.002 ? w[a]! : n[a]! + d * k; moving = true; } } if (moving) this.barsAt = -1;
    const t = this.calm ? 0 : dt; S.uTime!.value += t; time.value += t; this.look.lerp(this.mouse, 1 - Math.exp(-dt * 2.5)); const o = this.orbit, q = this.calm ? 1 : 1 - Math.exp(-dt * 8); o.a += (o.ta - o.a) * q; o.e += (o.te - o.e) * q; o.d += (o.td - o.d) * q; this.evening += (this.eveningD - this.evening) * (this.calm ? 1 : 1 - Math.exp(-dt * 1.6));
    const b0 = this.cur.build, n0 = this.cur.night; this.pose(); this.layout(); this.light(); if (moving || this.dirty || Math.abs(b0 - this.cur.build) > 1e-4 || Math.abs(n0 - this.cur.night) > 1e-4) { this.r.shadowMap.needsUpdate = this.frame % 2 === 0 || !moving; this.dirty = this.frame % 2 === 1; }
    this.ripples.size.set(this.now.hw * 2, this.now.hl * 2); if (this.pool.water.visible && !this.calm) { const hw = this.now.hw, hl = this.now.hl; if (this.design.blade && this.cur.build > 4.95 && this.frame % 3 === 0) this.ripples.drop(-hw + 0.42, this.bladeZ() + (Math.random() - 0.5) * 1.3, 0.16, 0.035 * Math.random()); if (Math.random() < dt * 0.35) this.ripples.drop((Math.random() * 2 - 1) * hw * 0.9, (Math.random() * 2 - 1) * hl * 0.9, 0.12, 0.03); this.float(dt); this.ripples.step(2); } else this.float(0);
    this.pool.u.uSim.value = this.ripples.texture; for (const b of [this.pool, this.spa]) b.u.uCam.value.copy(this.cam.position).sub(b.group.position);
    this.garden.sky.position.copy(this.cam.position); this.tags();
  }
  private tags() {
    if (!this.onTags || this.free <= 0.02) return; const { hw, hl, raise, dd } = this.now, y = raise + 0.05, near = hl + 0.45, pt = (v: THREE.Vector3) => { v.project(this.cam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h }; }, on = this.free > 0.9; void dd; const s = -1;
    this.onTags([{ id: 'l', ...pt(V(s * (hw + 0.5), y, 0)), on }, { id: 'w', ...pt(V(0, y, near)), on }, { id: 'deep', ...pt(V(0, y, -hl * 0.72)), on }]);
  }
  private render() { this.cam.updateMatrixWorld(); if (this.pool.water.visible && (this.frame % 2 === 0 || this.fps > 50)) this.reflect(); this.r.render(this.scene, this.cam); }
  /** Every shader is handed to the graphics driver at once, so it can work on them side by side. One after the other took three times as long. */
  private async compile(progress: (k: number) => void) {
    const r = this.r, off: THREE.Object3D[] = []; r.debug.checkShaderErrors = import.meta.env.DEV; this.timeline = 0; this.pose(); this.layout(); this.light();
    this.scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true; } }); r.compile(this.scene, this.cam); r.setRenderTarget(this.reflRT); r.compile(this.scene, this.reflCam); r.setRenderTarget(null); off.forEach((o) => (o.visible = false));
    const all = (r.info.programs ?? []) as unknown as { isReady(): boolean }[], end = performance.now() + 20000; for (;;) { const n = all.filter((p) => p.isReady()).length; progress(n / all.length); if (n === all.length || performance.now() > end) return; await new Promise((ok) => setTimeout(ok, 40)); }
  }
  /** Compile everything and draw each stage once behind the loading screen, so scrolling never waits. */
  async warm(progress: (k: number) => void) { await this.compile((k) => progress(k * 0.7)); const list = [3, 4.5, 5.5, 8, 6.5, 1.5, 2.5, 0]; const keep = this.timeline; for (let i = 0; i < list.length; i++) { this.timeline = list[i]!; this.step(0.016); this.r.shadowMap.needsUpdate = true; this.render(); progress(0.7 + ((i + 1) / list.length) * 0.3); await new Promise((r) => setTimeout(r, 0)); } this.timeline = keep; this.dirty = true; this.step(0.016); this.render(); }
  /** For tests: what is on screen right now. */
  /** Where the four corners of the pool are on the screen, in pixels */
  corners() { const { hw, hl, raise } = this.now; this.cam.updateMatrixWorld(); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const v = V(i! * hw, raise, j! * hl).project(this.cam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h }; }); }
  state() { return { ...this.cur, ...this.now, timeline: this.timeline, fps: this.fps, scale: this.scale, free: this.free, tris: this.r.info.render.triangles, calls: this.r.info.render.calls, ring: this.ring.position.toArray(), orbit: this.orbit.a }; }
  dispose() { this.play(false); this.r.dispose(); }
}
