// What the things that stand outside the room share: the soft glow round one of them, and the
// transparent list their materials go on, as nothing outside is ever seen through the glass.
import {
  AdditiveBlending,
  type ColorRepresentation,
  type Material,
  type Mesh,
  type Object3D,
  Sprite,
  SpriteMaterial,
} from 'three';
import { softTex } from '../helpers';

// A soft glow round a thing that stands outside the room, `size` across, dark until its opacity
// rises (the safe's, mockup 1270–1271).
export function glowSprite(color: ColorRepresentation, size: number): Sprite {
  const s = new Sprite(
    new SpriteMaterial({
      map: softTex(),
      color,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  s.scale.setScalar(size);
  s.renderOrder = 9;
  s.visible = false;
  return s;
}

// What stands outside the room is never seen through the glass, so its materials go on the
// transparent list, at full opacity and writing depth: they look the same, and the glass's
// transmission pass no longer draws them a second time each frame (mockup 1259–1267). `own` are
// the things' own materials, which their makers keep and change, and are moved as they are; a
// shared one is copied once for all of them. Gives back the copies.
export function onTransparentList(bodies: Object3D[], own: Material[]): Material[] {
  const copies = new Map<Material, Material>();
  const move = (m: Material): Material => {
    if (m.transparent) return m;
    let c = own.includes(m) ? m : copies.get(m);
    if (c === undefined) {
      c = m.clone();
      copies.set(m, c);
    }
    c.transparent = true;
    c.depthWrite = true;
    c.forceSinglePass = true;
    return c;
  };
  for (const body of bodies) {
    body.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(move) : move(mesh.material);
    });
  }
  return [...copies.values()];
}
