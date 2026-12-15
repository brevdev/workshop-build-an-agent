// The renderer, its bloom and the light the scene is lit by (mockup 243–285): ACES tone mapping,
// soft VSM shadows, a room-sized environment to reflect, fog that fades the desk into the dark,
// and bloom only for the brightest glows. The quality steps take it apart in order.
import {
  ACESFilmicToneMapping,
  type Camera,
  Color,
  Fog,
  HalfFloatType,
  PMREMGenerator,
  type Scene,
  SRGBColorSpace,
  type Texture,
  Vector2,
  VSMShadowMap,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { setMaxAnisotropy } from '../helpers';
import { C } from '../palette';
import type { QualityStep } from './quality';

export type Renderer = {
  readonly renderer: WebGLRenderer;
  // The room-sized reflections, for the materials that take their own.
  readonly environment: Texture;
  render(): void;
  // In CSS px; the canvas's own style is the host's.
  setSize(width: number, height: number): void;
  // Bloom goes at step 2, shadows at step 3, and the pixel ratio drops to 1 at step 4. The glass,
  // step 1, is the parts' to change; shadows going is the world's to tell the materials.
  setQuality(step: QualityStep): void;
  // Compiles the shaders of every material in the scene now, as the frames to come will draw it:
  // those of what it hides too, such as the tools and the pieces still to come, and the capsules.
  warm(): void;
  // How many shader programs the renderer holds, for the test hook.
  programs(): number;
  // The graphics card's name, as the browser gives it.
  gpu(): string;
  dispose(): void;
};

const pixelRatio = (step: QualityStep) =>
  step >= 4 ? 1 : Math.min(window.devicePixelRatio || 1, 2);

// Throws when the canvas gives no WebGL2 context.
export function createRenderer(canvas: HTMLCanvasElement, scene: Scene, camera: Camera): Renderer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(pixelRatio(0));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

  scene.background = new Color(C.n0d);
  scene.fog = new Fog(C.n0d, 24, 44);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.42;

  // Bloom, tight: the wide mips would wash a green haze over the whole room, and the robot's black
  // face. The composer draws into a multisampled target, as the canvas's own antialiasing does
  // not reach it.
  const size = renderer.getSize(new Vector2());
  const composer = new EffectComposer(
    renderer,
    new WebGLRenderTarget(size.x, size.y, { samples: 4, type: HalfFloatType }),
  );
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(size.clone(), 0.55, 0.0, 2.5);
  bloom.compositeMaterial.uniforms.bloomFactors.value = [1.0, 0.55, 0.2, 0.05, 0.0];
  composer.addPass(bloom);
  const output = new OutputPass();
  composer.addPass(output);

  return {
    renderer,
    environment: envTarget.texture,
    render: () => composer.render(),
    setSize(width, height) {
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
    },
    setQuality(step) {
      bloom.enabled = step < 2;
      renderer.shadowMap.enabled = step < 3;
      const ratio = pixelRatio(step);
      if (ratio !== renderer.getPixelRatio()) {
        renderer.setPixelRatio(ratio);
        composer.setPixelRatio(ratio);
      }
    },
    // three's compile reaches every mesh of the scene, shown or hidden, and takes the lights that
    // are shown, which are the frames' own: lights.ts never adds, takes away or hides one. It
    // compiles into the composer's target, where the room is drawn: a target leaves out the tone
    // mapping and the colour space that the output pass adds, and three compiles both into each
    // shader. Where the browser compiles in parallel (KHR_parallel_shader_compile), nothing waits
    // here for the programs to be ready: the first frame waits only for those it draws.
    warm() {
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(composer.readBuffer);
      renderer.compile(scene, camera);
      renderer.setRenderTarget(was);
    },
    programs: () => renderer.info.programs?.length ?? 0,
    gpu: () => gpuName(renderer.getContext()),
    // Lets go of the GPU context as well, at once: a browser keeps only so many, and loses the
    // oldest past that, and a booth day makes a world for every stage and every take-home. The
    // canvas is left with a dead context, as no world comes to it again (Room3D makes one per
    // mount). three drops its own listeners first, and the world its own (world.ts), so the loss
    // is no one's news.
    dispose() {
      bloom.dispose();
      output.dispose();
      composer.dispose();
      envTarget.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

// From WEBGL_debug_renderer_info where the browser has it, else what it names as the renderer.
function gpuName(gl: WebGL2RenderingContext | WebGLRenderingContext): string {
  try {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name: unknown = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    return typeof name === 'string' && name !== '' ? name : 'unknown';
  } catch {
    return 'unknown';
  }
}
