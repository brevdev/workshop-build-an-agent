// What makes the 3D room's world on a canvas. The scene's chunk, which brings three with it, is
// loaded only here, and only when a room is drawn; everything else imports the scene's types alone,
// which leave nothing in the bundle. Tests hand Room3D a factory of their own (test/fakeWorld.ts).
import { createContext } from 'react';
import type { World, WorldOptions } from '../../scene';

export type WorldFactory = (canvas: HTMLCanvasElement, options: WorldOptions) => Promise<World>;

// Throws, as createWorld does, where the browser cannot draw the room after all, and fails where
// the scene's chunk cannot be loaded.
export const defaultWorldFactory: WorldFactory = async (canvas, options) => {
  const { createWorld } = await import('../../scene');
  return createWorld(canvas, options);
};

export const WorldFactoryContext = createContext<WorldFactory>(defaultWorldFactory);
