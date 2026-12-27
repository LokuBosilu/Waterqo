import * as THREE from 'three';
import { SHELL_F, SHELL_V, WATER_F, WATER_V } from './glsl';
import type { Tile } from '../../shared/pool';

type U = Record<string, THREE.IUniform>;
const c = (h: string) => new THREE.Color(h);
/** a, b, accent, grout, tile size in metres, how uneven */
export const TILE_LOOK: Record<Tile, [string, string, string, string, number, number]> = {
  blue: ['#0d4fa3', '#1f78c4', '#5fb7e0', '#9fc3d6', 0.05, 0.35],
  white: ['#dfe9ea', '#f2f6f5', '#cfe3e6', '#c3cdcf', 0.05, 0.08],
  wall: ['#5fb6d6', '#74c4e0', '#63bada', '#e6f2f4', 0.2, 0.07],
  sukabumi: ['#5f8f7c', '#8bb09a', '#a9c4a0', '#7d9486', 0.15, 0.4],
  slate: ['#2c3338', '#454d52', '#5d5f5a', '#23282b', 0.24, 0.5],
};
/** Values that are the same for every body of water in the scene. */
export const S: U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() }, uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() },
  uCaustic: { value: null }, uSoil: { value: null }, uConc: { value: null }, uWaves: { value: null }, uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uLightCol: { value: new THREE.Color('#bff3ff') }, uLights: { value: 0 },
  uTA: { value: c('#0d4fa3') }, uTB: { value: c('#1f78c4') }, uTC: { value: c('#5fb7e0') }, uGrout: { value: c('#9fc3d6') }, uCell: { value: 0.05 }, uVar: { value: 0.3 },
};
const shellGeo = (() => { // five inward faces of a unit box, open at the top
  const f = (a: number[][], n: number[]) => a.flatMap((p) => [...p, ...n]), h = 0.5, v = [
    ...f([[-h, -1, -h], [-h, -1, h], [h, -1, h], [-h, -1, -h], [h, -1, h], [h, -1, -h]], [0, 1, 0]),
    ...f([[-h, -1, -h], [-h, 0, -h], [-h, 0, h], [-h, -1, -h], [-h, 0, h], [-h, -1, h]], [1, 0, 0]),
    ...f([[h, -1, h], [h, 0, h], [h, 0, -h], [h, -1, h], [h, 0, -h], [h, -1, -h]], [-1, 0, 0]),
    ...f([[h, -1, -h], [h, 0, -h], [-h, 0, -h], [h, -1, -h], [-h, 0, -h], [-h, -1, -h]], [0, 0, 1]),
    ...f([[-h, -1, h], [-h, 0, h], [h, 0, h], [-h, -1, h], [h, 0, h], [h, -1, h]], [0, 0, -1])];
  const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(new Float32Array(v), 6);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3)); return g;
})();
const waterGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** One body of water: its walls and floor, and the water that fills it. */
export class Basin {
  group = new THREE.Group(); shell: THREE.Mesh; water: THREE.Mesh;
  u = {
    uHalf: { value: new THREE.Vector2(2.3, 4.6) }, uDeep: { value: new THREE.Vector2(1.07, 1.5) }, uLevel: { value: 0 }, uTileP: { value: 1 }, uConcrete: { value: 1 }, uStars: { value: 0 }, uSteps: { value: 0 }, uLip: { value: 0 },
    uCam: { value: new THREE.Vector3() }, uRipple: { value: 1 }, uReflOn: { value: 1 }, uFoam: { value: new THREE.Vector4(0, 0, 1, 0) }, uSim: { value: null as THREE.Texture | null }, uSimPx: { value: new THREE.Vector2(1 / 128, 1 / 256) },
    uStep: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
  };
  constructor(bubbles = false) {
    const uniforms = { ...S, ...this.u } as U;
    this.shell = new THREE.Mesh(shellGeo, new THREE.ShaderMaterial({ uniforms, vertexShader: SHELL_V, fragmentShader: SHELL_F }));
    this.water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({ uniforms, vertexShader: WATER_V, fragmentShader: WATER_F, defines: bubbles ? { BUBBLES: 1 } : {} }));
    this.shell.frustumCulled = this.water.frustumCulled = false; this.group.add(this.shell, this.water);
  }
}
