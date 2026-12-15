import type { CSSProperties } from 'react';
import type { MenuModel, Seats } from '../api/types';
import { markMask } from './makerMark';
import './ModelBadge.css';

type ModelBadgeProps = {
  model: MenuModel;
  tier: keyof Seats | null;
  // Over a reply in the chat, where the badge says who is answering: the same words, signed
  // with the maker's mark, in a pill of the model's color.
  signed?: boolean;
  // Signed, and its model is answering now: the mark breathes until the answer is whole.
  live?: boolean;
};

// Which model made a reply, a step, or a line of the shell's feed: its short name in its color,
// which in the run names a model and nothing else, and on a reply the seat it sits in for this
// build (seatOf), as a grey word, never in the model's color. It reads as its words.
//
// Signed, it is the signature over a reply in the chat: the maker's mark before the words, cut
// from the model's color as its card's is cut from grey (makerMark.ts), or a dot of that color
// for a maker with no mark in the folder. The mark is for the eye, and adds no word.
export function ModelBadge({ model, tier, signed = false, live = false }: ModelBadgeProps) {
  const mask = signed ? markMask(model) : undefined;
  return (
    <span
      className="model-badge"
      data-signed={signed || undefined}
      data-live={(signed && live) || undefined}
      style={{ '--model-color': model.color } as CSSProperties}
    >
      {signed && (
        <span
          className="model-badge-mark"
          data-dot={mask === undefined || undefined}
          aria-hidden="true"
          style={mask}
        />
      )}
      <span className="model-badge-name">{model.short}</span>
      {tier !== null && <span className="model-badge-tier"> · {tier}</span>}
    </span>
  );
}
