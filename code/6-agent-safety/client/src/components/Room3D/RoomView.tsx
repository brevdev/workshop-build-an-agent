import { type ReactNode, useState } from 'react';
import { type BoothRoom3DProps, Room3D } from './Room3D';

// The room on a screen: the 3D room, or `fallback`, the screen's 2D room, where the 3D room cannot
// be drawn. Once it has fallen back, the 2D room stays for as long as the screen does. Every
// reason is the 3D room's to give (Room3D, which lists them): the address asks for the flat
// room; a room too slow earlier in this tab and session; no WebGL2; no GPU; a scene that does
// not start; a lost context; a room too slow; and an error, the world's own, the director's, or
// the world's as it is told. The next screen tries the 3D room again after a lost context or an
// error, and draws the 2D room at once after a room too slow, in the same session. jsdom has
// no WebGL2, so every screen's test sees the 2D room. The room's handle (BoothRoom3DProps: ref)
// goes on to the 3D room; the fallback, a room of the screen's own, takes its own: the stage's
// is the flat booth room (BoothRoom2D).
export function RoomView({
  fallback,
  ...props
}: BoothRoom3DProps & { fallback: ReactNode }): ReactNode {
  const [flat, setFlat] = useState(false);
  if (flat) return fallback;
  return <Room3D {...props} onFallback={() => setFlat(true)} />;
}
