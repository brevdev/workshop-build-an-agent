// What a keyboard, and a hand, reach among the booth room's words (BoothWords.tsx): the place for
// the focus of each thing in the room and each plate on its door, and Reset view.
import { type CSSProperties, useCallback, useLayoutEffect, useRef } from 'react';
import type { PieceName } from '../../api/types';
import type { Anchor } from '../../scene';
import type { OnSize } from './useSizes';
import { useTagSize } from './useTagSize';

type PlaceProps = {
  // What the place is called, and what holds of it, which a screen reader reads after its name.
  name: string;
  description: string;
  at: Anchor;
  // The handle the page finds it by: data-object, data-tool or data-plate, with its id.
  data: Record<`data-${string}`, string>;
  // A plate's place, which is small, as the plates stand close on the door.
  plate?: boolean;
  // The piece whose explainer it opens, or null for a thing that is no piece's.
  piece: PieceName | null;
  selected: PieceName | null;
  onSelect?: (piece: PieceName) => void;
  onFocus: () => void;
  onBlur: () => void;
};

// A place for the focus at a point of the scene, for a thing in the room or a plate on its door:
// its name, and what holds of it as its description. A piece's is a button, which opens the
// piece's explainer and says while that is the one open; any other is a picture's name. It takes
// no pointer (BoothWords.css): a press goes through it to the canvas.
export function Place({
  name,
  description,
  at,
  data,
  plate = false,
  piece,
  selected,
  onSelect,
  onFocus,
  onBlur,
}: PlaceProps) {
  const shared = {
    className: plate ? 'booth-word plate' : 'booth-word',
    style: { left: at.x, top: at.y },
    'aria-label': name,
    'aria-description': description,
    ...data,
    onFocus,
    onBlur,
  };
  if (piece === null || onSelect === undefined) return <div {...shared} role="img" tabIndex={0} />;
  return (
    <button
      {...shared}
      type="button"
      aria-current={selected === piece ? 'true' : undefined}
      onClick={(event) => {
        // Not the second click of a double click: the first opened the explainer.
        if (event.detail <= 1) onSelect(piece);
      }}
    />
  );
}

type ResetViewProps = {
  onClick: () => void;
  // The way it says its size (useSizes, as "reset"), for the card and the tags to keep off it.
  onSize: OnSize;
  style: CSSProperties;
};

// The way back to the room's own view, while the visitor's look is away from it, in the corner
// of the free band. It goes as the look comes home,
// which may be by itself while a keyboard has the focus on it: the room takes the focus first,
// never nowhere.
export function ResetView({ onClick, onSize, style }: ResetViewProps) {
  const button = useRef<HTMLButtonElement | null>(null);
  const measure = useTagSize('reset', onSize);
  const ref = useCallback(
    (node: HTMLButtonElement | null) => {
      button.current = node;
      measure(node);
    },
    [measure],
  );
  useLayoutEffect(() => {
    const node = button.current;
    return () => {
      if (node === null || document.activeElement !== node) return;
      node.closest<HTMLElement>('.room3d')?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <button
      ref={ref}
      type="button"
      className="room3d-reset-view"
      style={style}
      onClick={onClick}
    >
      <span aria-hidden="true">⟲</span> Reset view
    </button>
  );
}
