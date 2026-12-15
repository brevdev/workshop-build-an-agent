// The scene's shared materials (mockup 350–373), made once and used by every part.
import { Color, DoubleSide, type Texture } from 'three';
import { phys, std } from './helpers';
import { C } from './palette';

export const M = {
  white: phys({ color: C.white, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.14 }),
  soft: phys({ color: C.ne6, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  green: phys({ color: C.green, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.18 }),
  green6: phys({ color: C.g600, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  ped: phys({ color: C.n2d, roughness: 0.8, clearcoat: 0.12, clearcoatRoughness: 0.7 }),
  toe: std({ color: C.n0d, roughness: 0.9 }),
  graphite: phys({
    color: C.n24,
    roughness: 0.4,
    metalness: 0.25,
    clearcoat: 0.8,
    clearcoatRoughness: 0.22,
  }),
  dark: phys({ color: C.n1a, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
  black: phys({ color: C.n0d, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 }),
  rubber: std({ color: C.n24, roughness: 0.85 }),
  chrome: phys({ color: C.naa, metalness: 1, roughness: 0.26, envMapIntensity: 0.5 }),
  brushed: phys({ color: C.naa, metalness: 1, roughness: 0.32, envMapIntensity: 0.6 }),
  safe: phys({
    color: C.n36,
    metalness: 0.55,
    roughness: 0.36,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  }),
  screen: phys({ color: C.n0d, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 }),
  paper: std({ color: C.white, roughness: 0.82, side: DoubleSide }),
};

// The glass: real transmission, ior 1.45, a faint green body tint; its edges are a material of
// their own, green, as real float glass is. At quality step 1 the sandbox turns it to plain
// transparent glass, which spares the transmission pass that draws the scene a second time.
export const glassMat = phys({
  color: C.white,
  metalness: 0,
  roughness: 0.035,
  transmission: 1,
  thickness: 0.12,
  ior: 1.45,
  attenuationColor: new Color(C.g100),
  attenuationDistance: 5,
  specularIntensity: 1,
  envMapIntensity: 2.0,
  depthWrite: false,
});
export const edgeMat = phys({
  color: C.g800,
  roughness: 0.1,
  clearcoat: 1,
  clearcoatRoughness: 0.05,
  emissive: C.green,
  emissiveIntensity: 0.05,
});
export const GLASS = [glassMat, edgeMat];

// The world's environment, for the materials the mockup gives one of their own, so that they
// reflect it at their own strength rather than the scene's: chrome, brushed metal and the glass.
export function setEnvironment(env: Texture | null): void {
  for (const m of [M.chrome, M.brushed, glassMat]) {
    m.envMap = env;
    m.needsUpdate = true;
  }
}

// A world lets go of its environment as it goes: the materials reflect nothing, if it is that
// world's they reflect. A world that goes after a newer one was made, as one whose scene loaded
// only after its room had gone, leaves them the newer world's.
export function dropEnvironment(env: Texture | null): void {
  if (M.chrome.envMap === env) setEnvironment(null);
}
