// The scene's handle for tests and the browser pass, on window.__room3d: the canvas is drawn for
// the eye, so a test reads the scene here, and drives it, as the mockup's window.mock let one.
// Every world sets it as it is made, in a build too, which the pass against the real backend uses.
import type { SceneCommand } from './commands';
import { HOME, type Look } from './engine/look';
import type { QualityStep } from './engine/quality';
import type { Anchors } from './world';

export type Room3DHook = {
  // Whether the world has drawn its first frame.
  ready: boolean;
  // The last 200 commands applied, the newest last.
  commands: SceneCommand[];
  // Where the room's words stand, as of the last frame that moved one.
  anchors: Anchors | null;
  // The frame rate while drawing, and the quality step, as the world last reported them.
  fps: number;
  step: QualityStep;
  // How many shader programs the renderer holds, as of the last frame or quality step.
  programs: number;
  // The attendee's look over the camera's view (engine/look.ts), as the world last set it.
  look: Look;
  apply(c: SceneCommand[]): void;
  // Ends every animation now, at its end state, before a test looks at the room at rest.
  settle(): void;
  // Brings the attendee's look home, as the Reset view button does.
  resetView(): void;
};

declare global {
  interface Window {
    __room3d?: Room3DHook;
  }
}

export const KEPT_COMMANDS = 200;

// A world's hook, put on the window in place of any before it.
export function createHook(
  world: { apply(c: SceneCommand[]): void; settle(): void; resetView(): void },
  step: QualityStep,
): Room3DHook {
  const hook: Room3DHook = {
    ready: false,
    commands: [],
    anchors: null,
    fps: 0,
    step,
    programs: 0,
    look: HOME,
    apply: (c) => world.apply(c),
    settle: () => world.settle(),
    resetView: () => world.resetView(),
  };
  window.__room3d = hook;
  return hook;
}

export function keepCommands(hook: Room3DHook, commands: SceneCommand[]): void {
  hook.commands.push(...commands);
  if (hook.commands.length > KEPT_COMMANDS) {
    hook.commands.splice(0, hook.commands.length - KEPT_COMMANDS);
  }
}

// Takes the hook off the window as its world goes, unless a newer world's has taken its place.
export function dropHook(hook: Room3DHook): void {
  if (window.__room3d === hook) delete window.__room3d;
}
