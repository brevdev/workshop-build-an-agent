// What is printed on the room's objects: a label drawn on a canvas as a texture, and a flat decal
// that wears it (mockup 409, 415–416). Their words are the app's: an object's name, a path, the
// key's placeholder.
import {
  type CanvasTexture,
  Mesh,
  type MeshStandardMaterialParameters,
  PlaneGeometry,
} from 'three';
import { ctex, cv, std } from '../helpers';

export const MONO = '"JetBrains Mono", "SF Mono", Menlo, monospace';
export const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

export function labelTex(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
): CanvasTexture {
  const [c, g] = cv(w, h);
  draw(g, w, h);
  return ctex(c);
}

export function decal(
  w: number,
  h: number,
  tex: CanvasTexture,
  o: MeshStandardMaterialParameters = {},
): Mesh {
  const m = new Mesh(
    new PlaneGeometry(w, h),
    std({ map: tex, roughness: 0.6, transparent: true, ...o }),
  );
  m.userData.noShadow = true;
  return m;
}
