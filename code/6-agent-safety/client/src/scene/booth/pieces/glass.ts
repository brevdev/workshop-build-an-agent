// The sandbox's glass case (mockup 13, 1481 to 1536): five panes with green edges standing in a
// graphite channel, the pane on the door's side whole until the door is cut in it, on the
// sandbox's second beat, and a soft glint that sweeps the front and the door's side as it lands.
// Its edges glow with the sandbox: a moment as the glass lands, and in pulses while the sandbox
// is still being made. From quality step 1 the glass is plain and transparent, which spares the
// transmission pass that draws the scene a second time each frame.
import {
  AdditiveBlending,
  type CanvasTexture,
  ClampToEdgeWrapping,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  Path,
  PlaneGeometry,
  Shape,
  type Texture,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { QualityStep } from '../../engine/quality';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, lerp, phys, rgeo, rrShape } from '../../helpers';
import { edgeMat, glassMat, M } from '../../materials';
import { C } from '../../palette';
import { CASE, DOOR } from '../layout';
import { dropIn, type Faller, type Kit, standStill } from './beats';

export type Glass = {
  faller: Faller;
  // The pane on the door's side, turned to face out: the door, its plates and its lamp stand in
  // its frame, x toward the back, y up from the case's base, z out of the room.
  face: Group;
  // A pane of the glass in `parent`, from (x0, y0) to (x1, y1), which follows the quality step.
  pane(parent: Group, x0: number, x1: number, y0: number, y1: number, order: number): Mesh;
  // It drops in, lands in its dust, and a glint sweeps it as its edges glow a moment; with calm
  // motion it is there.
  arrive(): void;
  // At rest, standing or not, as a snapshot draws it.
  rest(shown: boolean): void;
  // The pane on the door's side: with the door's hole cut in it, or whole.
  doorway(cut: boolean): void;
  // A glint sweeps the front and the door's side.
  glint(ms: number, delay?: number): void;
  // The glow its landing gives its edges, 0 to 1.
  glow(): number;
  // Shows the edges at `glow`, 0 to 1.
  paint(glow: number): void;
  setQuality(step: QualityStep): void;
  dispose(): void;
};

export function buildGlass(kit: Kit, env: Texture | null): Glass {
  const { anim } = kit;
  const { w, d, h, t } = CASE;
  const root = at(new Group(), 0, CASE.y, 0);
  const body = new Group();
  body.name = 'glass';
  body.userData.pick = 'glass';
  body.visible = false;
  root.add(body);
  kit.root.add(root);

  // The glass and its green edges, and the plain glass that stands in for it from step 1. That one
  // only reflects: black, it adds its reflections over what is behind it, so that the room shows
  // through as clearly as through the real glass, where a pale see-through pane would haze it over.
  const edge = edgeMat.clone();
  const plainGlass = phys({
    color: C.black,
    metalness: 0,
    roughness: 0.035,
    transparent: true,
    blending: AdditiveBlending,
    specularIntensity: 1,
    envMap: env,
    envMapIntensity: 2.0,
    depthWrite: false,
  });
  const real: Material[] = [glassMat, edge];
  const plain: Material[] = [plainGlass, edge];
  let plainNow = false;
  const panes: Mesh[] = [];

  function pane(
    parent: Group,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    order: number,
    holes: Path[] = [],
  ): Mesh {
    const s = new Shape();
    s.moveTo(x0, y0);
    s.lineTo(x1, y0);
    s.lineTo(x1, y1);
    s.lineTo(x0, y1);
    s.lineTo(x0, y0);
    s.holes.push(...holes);
    const g = new ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, -t / 2);
    const m = new Mesh(g, plainNow ? plain : real);
    m.renderOrder = order;
    m.userData.noShadow = true;
    parent.add(m);
    panes.push(m);
    return m;
  }

  pane(body, -w / 2, w / 2, 0, h, 4).position.set(0, 0, d / 2 - t / 2);
  pane(body, -w / 2, w / 2, 0, h, 1).position.set(0, 0, -d / 2 + t / 2);
  const left = pane(body, -d / 2 + t, d / 2 - t, 0, h, 1);
  left.rotation.y = Math.PI / 2;
  left.position.set(-w / 2 + t / 2, 0, 0);
  // The door's side: whole as the glass lands, and with the door's hole once the door is cut.
  const hole = rrShape(DOOR.w, DOOR.h, 0.2, -DOOR.z, DOOR.cy, Path);
  const cut = pane(body, -d / 2 + t, d / 2 - t, 0, h, 3, [hole]);
  cut.name = 'pane:door';
  cut.visible = false;
  const whole = pane(body, -d / 2 + t, d / 2 - t, 0, h, 3);
  whole.name = 'pane:solid';
  for (const side of [cut, whole]) {
    side.rotation.y = Math.PI / 2;
    side.position.set(w / 2 - t / 2, 0, 0);
  }
  const top = pane(body, -w / 2, w / 2, -d / 2, d / 2, 3);
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, h + t / 2, 0);

  // The graphite channel the glass stands in.
  const rails = [
    rgeo(w + 0.08, 0.12, 0.1, 0.035),
    rgeo(w + 0.08, 0.12, 0.1, 0.035),
    rgeo(0.1, 0.12, d - 0.1, 0.035),
    rgeo(0.1, 0.12, d - 0.1, 0.035),
  ];
  rails[0].translate(0, 0.06, d / 2 - t / 2);
  rails[1].translate(0, 0.06, -d / 2 + t / 2);
  rails[2].translate(-w / 2 + t / 2, 0.06, 0);
  rails[3].translate(w / 2 - t / 2, 0.06, 0);
  body.add(new Mesh(mergeGeometries(rails), M.dark));

  const face = new Group();
  face.rotation.y = Math.PI / 2;
  face.position.set(w / 2 - t / 2, 0, 0);
  body.add(face);

  // A soft glint that sweeps across the front and the door's side as the glass lands, and as the
  // door is cut. It is light, and no thing to point at.
  const [gc, gg] = cv(512, 64);
  const gr = gg.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.46, 'rgba(255,255,255,0)');
  gr.addColorStop(0.5, 'rgba(255,255,255,1)');
  gr.addColorStop(0.56, 'rgba(255,255,255,0)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  gg.fillStyle = gr;
  gg.fillRect(0, 0, 512, 64);
  const glints: { material: MeshBasicMaterial; map: CanvasTexture }[] = [];
  const sheen = (gw: number, gh: number) => {
    const map = ctex(gc);
    map.wrapS = ClampToEdgeWrapping;
    map.offset.x = 1;
    const material = new MeshBasicMaterial({
      map,
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    material.visible = false;
    glints.push({ material, map });
    const m = new Mesh(new PlaneGeometry(gw, gh), material);
    m.userData.noShadow = true;
    m.userData.noPick = true;
    m.renderOrder = 6;
    return m;
  };
  body.add(at(sheen(w, h), 0, h / 2, d / 2 + 0.004));
  const side = sheen(d, h);
  side.rotation.y = Math.PI / 2;
  body.add(at(side, w / 2 + 0.004, h / 2, 0));

  const faller: Faller = {
    root,
    body,
    dropH: 3.4,
    squash: 0.22,
    dust: { radius: 3.0, n: 22 },
    blob: null,
  };
  // The glow its landing gives the edges, and the owners of that glow and of the glints.
  const landed = { k: 0 };
  const GLOW = {};
  const GLINT = {};

  function glint(ms: number, delay = 0): void {
    if (kit.calm()) return;
    glints.forEach(({ material, map }, i) => {
      anim.to({}, {}, ms, {
        owner: GLINT,
        ease: EASE.io,
        delay: delay + i * 220,
        onUpdate: (e) => {
          material.visible = true;
          map.offset.x = lerp(0.62, -0.62, e);
          material.opacity = Math.sin(e * Math.PI) * 0.55;
        },
        onDone: () => {
          material.opacity = 0;
          material.visible = false;
        },
      });
    });
  }

  function rest(shown: boolean): void {
    standStill(kit, faller, shown);
    anim.cancel(GLOW);
    anim.cancel(GLINT);
    landed.k = 0;
    for (const { material } of glints) {
      material.opacity = 0;
      material.visible = false;
    }
  }

  return {
    faller,
    face,
    pane,
    arrive() {
      rest(true);
      if (kit.calm()) return;
      dropIn(kit, faller, () => {
        glint(1100);
        anim.to({}, {}, 900, {
          owner: GLOW,
          onUpdate: (_e, k) => (landed.k = Math.sin(k * Math.PI) * 0.6),
          onDone: () => (landed.k = 0),
        });
      });
    },
    rest,
    doorway(open) {
      cut.visible = open;
      whole.visible = !open;
    },
    glint,
    glow: () => landed.k,
    paint(glow) {
      edge.emissiveIntensity = 0.05 + 3.2 * glow;
    },
    setQuality(step) {
      plainNow = step >= 1;
      for (const m of panes) m.material = plainNow ? plain : real;
    },
    dispose() {
      // Whichever glass is not on the panes now is not in the scene for the part to let go of.
      plainGlass.dispose();
      edge.dispose();
    },
  };
}
