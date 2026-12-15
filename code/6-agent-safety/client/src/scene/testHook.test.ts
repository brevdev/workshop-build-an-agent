import { afterEach, describe, expect, test, vi } from 'vitest';
import type { SceneCommand } from './commands';
import { createHook, dropHook, keepCommands } from './testHook';

function world() {
  return { apply: vi.fn(), settle: vi.fn(), resetView: vi.fn() };
}

const todo = (n: number): SceneCommand => ({ kind: 'todo', lines: [`line ${n}`] });

afterEach(() => {
  delete window.__room3d;
});

describe('the test hook', () => {
  test('a world puts its hook on the window, not ready yet', () => {
    const hook = createHook(world(), 3);

    expect(window.__room3d).toBe(hook);
    expect(hook).toMatchObject({ ready: false, commands: [], anchors: null, fps: 0, step: 3 });
  });

  test('apply, settle and resetView reach the world', () => {
    const w = world();
    const hook = createHook(w, 0);

    hook.apply([{ kind: 'flick' }]);
    hook.settle();
    hook.resetView();

    expect(w.apply).toHaveBeenCalledWith([{ kind: 'flick' }]);
    expect(w.settle).toHaveBeenCalled();
    expect(w.resetView).toHaveBeenCalled();
  });

  test('keeps the last 200 commands applied', () => {
    const hook = createHook(world(), 0);

    keepCommands(hook, Array.from({ length: 150 }, (_, n) => todo(n)));
    keepCommands(hook, Array.from({ length: 100 }, (_, n) => todo(150 + n)));

    expect(hook.commands).toHaveLength(200);
    expect(hook.commands[0]).toEqual(todo(50));
    expect(hook.commands[199]).toEqual(todo(249));
  });

  test('a newer world’s hook stays when an older world goes', () => {
    const older = createHook(world(), 0);
    const newer = createHook(world(), 0);

    dropHook(older);
    expect(window.__room3d).toBe(newer);
    dropHook(newer);
    expect(window.__room3d).toBeUndefined();
  });
});
