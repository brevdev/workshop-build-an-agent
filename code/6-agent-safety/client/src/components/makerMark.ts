import type { CSSProperties } from 'react';
import type { MenuModel } from '../api/types';

// The mark of a model's maker, as the style of a box that is cut to it: a CSS mask. The demo cut
// it from a folder of makers' logos (its builder's marks.ts); that folder is not in this client,
// whose repository carries no third-party marks, so there is never a mark: what draws it then
// draws a dot, or the maker's name in words.
export const markMask: (model: Pick<MenuModel, 'label'>) => CSSProperties | undefined = () =>
  undefined;
