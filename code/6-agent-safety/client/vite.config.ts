/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { hoverByMouse } from './src/styles/hoverByMouse.ts'

// The lab's server (lab/server), which the dev server forwards the API to. Set VITE_API_TARGET to
// reach one on another address or port.
const apiTarget = process.env.VITE_API_TARGET || 'http://127.0.0.1:8008'

// https://vite.dev/config/
export default defineConfig({
  // The built page asks for its scripts, styles and fonts relative to itself (./assets/…):
  // JupyterLab serves it at <base>/proxy/<port>/ and passes on only what is under that prefix.
  base: './',
  plugins: [react()],
  // A hover look holds under a mouse and never after a finger's tap: each rule that hovers is
  // rewritten as the stylesheets are built, and as the dev server hands them out.
  css: { postcss: { plugins: [hoverByMouse()] } },
  build: {
    // The build goes to site/, which is committed: the lab's server (lab/server) serves it, so a
    // learner's machine needs no Node. `npm run build` ends by writing site/build.json
    // (scripts/stamp-build.mjs), and tests/test_client_build.py fails when the committed build
    // is not the one this source makes.
    outDir: 'site',
    // Two chunks pass Vite's 500 kB, both on purpose. three.js stays in a lazy chunk, about 630 kB,
    // with what its users share, the tools among it. Two things load it, each by a dynamic import
    // and none for the first paint: a screen that draws the 3D room (worldFactory.ts), and the
    // builder's pictures of its tools, which are asked for seconds
    // after the builder is first painted, and only where they are drawn (hooks/useToolPictures.ts).
    // The room's own chunk, the robot in it, is about 130 kB more, and the pictures' a few kB.
    // The idle screen's robot (greeterFactory.ts) loaded three too, and is in no chunk now that
    // no screen shows it. The entry, about 660 kB, carries the app: React, the 3D room's host and
    // the director, and no three. 800 kB warns again should three ever reach the entry, which
    // would pass 1 MB.
    chunkSizeWarningLimit: 800,
  },
  server: {
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    globals: true,
    // Each test file in a child process of its own, as vitest's default is today: said here, so
    // that it stays so.
    pool: 'forks',
  },
})
