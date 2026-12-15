// What every view of the room is set on, and the light it is seen by: the desk, out to the fog
// (mockup 13, 758–759), and the studio lights (644–653). The mat on the desk and the pedestal are
// the booth room's (booth/floor.ts).
import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PlaneGeometry,
  type Scene,
  SpotLight,
  type Texture,
} from 'three';
import { std } from './helpers';
import { C } from './palette';

export function buildStage(scene: Scene, env: Texture): void {
  // The desk, out to the fog.
  const desk = new Mesh(
    new PlaneGeometry(160, 160),
    std({ color: C.n11, roughness: 0.78, envMap: env, envMapIntensity: 0.12 }),
  );
  desk.rotation.x = -Math.PI / 2;
  desk.receiveShadow = true;
  desk.userData.noShadow = true;
  scene.add(desk);

  // Studio lights: a soft key spot that casts the shadows, a fill, two rims, a whisper of sky.
  const key = new SpotLight(C.white, 3.3, 0, 0.4, 1, 0);
  key.position.set(-6, 16, 10);
  key.target.position.set(1, 0, 0.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 10;
  key.shadow.blurSamples = 20;
  key.shadow.bias = -0.0003;
  key.shadow.camera.near = 8;
  key.shadow.camera.far = 40;
  scene.add(key, key.target);
  const fill = new DirectionalLight(C.white, 0.6);
  fill.position.set(13, 6, 7);
  const rim = new DirectionalLight(C.white, 1.5);
  rim.position.set(-7, 9, -12);
  const rim2 = new DirectionalLight(C.white, 0.75);
  rim2.position.set(11, 8, -9);
  scene.add(fill, rim, rim2, new HemisphereLight(C.white, C.n11, 0.22));
}
