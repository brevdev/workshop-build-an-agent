// The page's modal layers: the presenter menu and the connection overlay, each an element with
// aria-modal="true", over the screen and anything it has open. They are drawn in the order they
// stand in the page, so the last is on top: the one that keys and the focus are for.

// The modal on top of the page: the last one in it.
export function topLayer(): Element | null {
  const layers = document.querySelectorAll('[aria-modal="true"]');
  return layers.item(layers.length - 1);
}

// Whether the focus is lost: on nothing, on the page itself, on a resting place that holds it for
// no one (data-focus-rest: the 3D room's box, which takes it from a press on the room, or from
// Reset view as that goes), or still inside `layer` as it goes.
export function focusLost(layer: Element | null = null): boolean {
  const now = document.activeElement;
  return (
    now === null ||
    now === document.body ||
    now.hasAttribute('data-focus-rest') ||
    (layer?.contains(now) ?? false)
  );
}

// As `layer` goes, gives the focus back to `before`, what had it when the layer came, if the focus
// went with the layer and `before` is still on the page. Focus that has gone on somewhere since,
// such as to another layer, stays there.
export function giveFocusBack(before: Element | null, layer: Element | null): void {
  if (focusLost(layer) && before instanceof HTMLElement && before.isConnected) before.focus();
}
