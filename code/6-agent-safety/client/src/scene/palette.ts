// The scene's colours, NVIDIA's (mockup 234–242).
import { Color } from 'three';

export const C = {
  green: '#76B900',
  g50: '#f0f9e0',
  g100: '#d4ed9e',
  g200: '#b8e15c',
  g300: '#9cd51a',
  g400: '#8dc63f',
  g600: '#5a8f00',
  g700: '#3f6600',
  g800: '#243d00',
  n0d: '#0d0d0d',
  n11: '#111111',
  n1a: '#1a1a1a',
  n24: '#242424',
  n2d: '#2d2d2d',
  n36: '#363636',
  n44: '#444444',
  n66: '#666666',
  n88: '#888888',
  naa: '#aaaaaa',
  ncc: '#cccccc',
  ne6: '#e6e6e6',
  white: '#ffffff',
  black: '#000000',
  amber: '#ffb300',
  amberD: '#ff8f00',
  red: '#f44336',
  redD: '#d32f2f',
};

// The tones a light or a glow takes, to copy from: off is black.
export const COL = {
  green: new Color(C.green),
  amber: new Color(C.amber),
  red: new Color(C.red),
  off: new Color(C.black),
  white: new Color(C.white),
};
