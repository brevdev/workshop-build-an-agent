// A level between 0 and 1 that eases to one end or the other and knows which way it is going:
// how lit the magnifier's lens is, how hard the Code lab's flasks boil. Asked to go where it is
// going already, it goes on as it was, so that a call's end that follows its result does not
// start a fade again. With calm motion it is there at once.
import type { Ease } from '../../engine/tween';
import type { ToolKit } from '.';

export type Ramp = {
  // The level now.
  readonly k: number;
  // Whether it is over 0, or on its way up from it: a ramp asked to rise is 0 until its first
  // frame.
  readonly up: boolean;
  // Eases to `goal` over `ms`, and tells `show` at each step.
  to(goal: 0 | 1, ms: number, ease: Ease): void;
  // At 0 at once, and going nowhere.
  reset(): void;
};

export function ramp(kit: Pick<ToolKit, 'tweens' | 'calm'>, show: () => void): Ramp {
  const level = { k: 0 };
  let going = 0;
  return {
    get k() {
      return level.k;
    },
    get up() {
      return level.k > 0 || going === 1;
    },
    to(goal, ms, ease) {
      if (goal === going) return;
      going = goal;
      kit.tweens.cancel(level);
      if (kit.calm()) {
        level.k = goal;
        show();
        return;
      }
      kit.tweens.to(level, { k: goal }, ms, { owner: level, ease, onUpdate: show });
    },
    reset() {
      kit.tweens.cancel(level);
      going = 0;
      level.k = 0;
      show();
    },
  };
}
