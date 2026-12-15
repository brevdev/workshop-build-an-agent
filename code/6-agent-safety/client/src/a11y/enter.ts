import type { KeyboardEvent } from 'react';

// Whether a key that goes down in a field is the Enter that sends what is typed in it, now that
// the page has no form to submit: JupyterLab's launcher opens it in a frame that submits none.
// Not the Enter that takes the word an input method is composing, which is the method's, as a
// form left it (Safari says so by the key's code alone, 229); and once for each press, not again
// for each repeat of a key held down, which would send the same words again while the first are
// on their way.
export function sendsOnEnter(event: KeyboardEvent<Element>): boolean {
  if (event.key !== 'Enter' || event.repeat) return false;
  return !event.nativeEvent.isComposing && event.keyCode !== 229;
}
