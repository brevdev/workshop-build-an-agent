// The cloud: where a model that does not run on this machine runs, a small cloud above and behind
// what stands outside, on the door's side (mockup 13, lines 1761 to 1785). Soft white puffs on a
// belly that glows NVIDIA green, with its name on a small label: "Cloud", and no company's, since
// the booth's visitors come from outside. Its belly lights up while a model there thinks. Unlike
// the mockup's it does not bob, so that a room at rest draws nothing.
import {
  AdditiveBlending,
  Color,
  CylinderGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { at, phys, softTex, sph, std } from '../helpers';
import { C } from '../palette';
import { labelTex, SANS } from '../room/decals';
import { CLOUD_AT } from './layout';

// What the cloud's pill says, and the pill: its canvas, and how tall it stands in the cloud's
// frame.
export const CLOUD_NAME = 'Cloud';
const NAME = { w: 304, h: 128, tall: 0.23 };

// Where the cloud's name stands, over its puffs: in its own frame.
export const CLOUD_TOP = new Vector3(0, 0.45, 0);

// The belly's glow at rest, and how much a thinking model adds to it, to the haze under it and to
// the puffs.
const BELLY = { rest: 2.4, more: 7 };
const HAZE = { rest: 0.42, more: 0.5 };
const PUFFS = 0.05;

export type Cloud = {
  // Where it floats; in it the cloud itself, which floats down as it comes.
  group: Group;
  body: Group;
  // Its own materials, which the transparent list moves as they are (outside.ts).
  own: Material[];
  // How brightly it glows over its rest, 0 to 1: a model in the cloud thinks.
  glow(k: number): void;
};

export function buildCloud(): Cloud {
  const group = at(new Group(), CLOUD_AT.x, CLOUD_AT.y, CLOUD_AT.z);
  group.scale.setScalar(CLOUD_AT.s);
  // Turned so that its label faces the camera.
  group.rotation.y = CLOUD_AT.yaw;
  const body = new Group();
  body.name = 'cloud-body';
  group.add(body);
  const puffs = phys({
    color: C.white,
    roughness: 0.62,
    sheen: 0.5,
    sheenColor: new Color(C.g50),
    sheenRoughness: 0.7,
    emissive: C.green,
    emissiveIntensity: 0,
  });
  const bellyMat = std({
    color: C.g800,
    emissive: C.green,
    emissiveIntensity: BELLY.rest,
    roughness: 0.5,
  });
  for (const [x, y, z, r] of [
    [-0.46, -0.05, -0.03, 0.25],
    [-0.18, 0.1, -0.05, 0.34],
    [0.17, 0.08, -0.06, 0.31],
    [0.45, -0.05, -0.03, 0.24],
    [0.0, -0.1, 0.1, 0.27],
    [-0.3, -0.12, 0.08, 0.2],
    [0.3, -0.12, 0.08, 0.2],
  ]) {
    body.add(at(sph(r, puffs, 32, 20), x, y, z));
  }
  const belly = new Mesh(new CylinderGeometry(0.58, 0.46, 0.05, 44), bellyMat);
  belly.scale.z = 0.42;
  belly.userData.noShadow = true;
  body.add(at(belly, 0, -0.27, 0));
  const haze = new Sprite(
    new SpriteMaterial({
      map: softTex(),
      color: new Color(C.green).multiplyScalar(1.5),
      transparent: true,
      opacity: HAZE.rest,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  haze.scale.set(2.0, 0.8, 1);
  haze.renderOrder = 8;
  body.add(at(haze, 0, -0.32, 0));

  // "Cloud", in white, on a dark pill with a green rim: the pill as tall as it was, and as wide
  // as the one word needs.
  const name = labelTex(NAME.w, NAME.h, (g, w, h) => {
    g.fillStyle = 'rgba(13,13,13,0.92)';
    g.beginPath();
    g.roundRect(5, 5, w - 10, h - 10, 58);
    g.fill();
    g.strokeStyle = C.green;
    g.lineWidth = 6;
    g.stroke();
    g.font = `800 60px ${SANS}`;
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.fillText(CLOUD_NAME, w / 2, 86);
  });
  const label = new Mesh(
    new PlaneGeometry((NAME.tall * NAME.w) / NAME.h, NAME.tall),
    new MeshBasicMaterial({ map: name, transparent: true, depthWrite: false }),
  );
  label.renderOrder = 9;
  label.userData.noShadow = true;
  body.add(at(label, 0, -0.08, 0.42));

  return {
    group,
    body,
    own: [puffs, bellyMat],
    glow(k) {
      bellyMat.emissiveIntensity = BELLY.rest + BELLY.more * k;
      haze.material.opacity = HAZE.rest + HAZE.more * k;
      puffs.emissiveIntensity = PUFFS * k;
    },
  };
}
