// The desk's lamp and mug (mockup 480–489), which the booth's desk sets on itself (booth/desk.ts).
import { ConeGeometry, DoubleSide, Group, Mesh, PointLight, TorusGeometry } from 'three';
import { at, cyl, phys, sph, std } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';

// The desk lamp, its foot at the origin: a lit bulb under a white shade, and the warm light it
// throws on the desk.
export function buildLamp(): Group {
  const lamp = new Group();
  lamp.add(at(cyl(0.09, 0.1, 0.03, M.graphite), 0, 0.015, 0));
  const arm = cyl(0.012, 0.012, 0.42, M.graphite, 10);
  arm.rotation.z = 0.3;
  lamp.add(at(arm, -0.06, 0.22, 0));
  const shade = new Mesh(
    new ConeGeometry(0.12, 0.14, 32, 1, true),
    phys({ color: C.white, roughness: 0.35, clearcoat: 1, side: DoubleSide }),
  );
  shade.rotation.z = 0.5;
  lamp.add(at(shade, -0.15, 0.42, 0));
  const bulb = sph(0.04, std({ color: C.white, emissive: C.white, emissiveIntensity: 3 }), 16, 12);
  bulb.userData.noShadow = true;
  lamp.add(at(bulb, -0.13, 0.38, 0));
  lamp.add(at(new PointLight(C.g50, 1.4, 2.4, 1.6), -0.12, 0.34, 0));
  return lamp;
}

// The mug, its foot at the origin.
export function buildMug(): Group {
  const mug = new Group();
  mug.add(at(cyl(0.055, 0.05, 0.1, M.white, 24), 0, 0.05, 0));
  mug.add(at(new Mesh(new TorusGeometry(0.03, 0.009, 8, 16), M.white), 0.06, 0.05, 0));
  return mug;
}
