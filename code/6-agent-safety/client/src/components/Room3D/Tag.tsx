import type { ComponentProps } from 'react';
import type { OnSize } from './useSizes';
import { useTagSize } from './useTagSize';

type TagProps = Omit<ComponentProps<'div'>, 'id'> & {
  // The tag's name among the sizes (useSizes): no id of the page's.
  id: string;
  onSize: OnSize;
  // A tag that will not come back, as a request's: its size is forgotten as it goes.
  forget?: boolean;
  [data: `data-${string}`]: string | undefined;
};

// A tag over the room, which says how large the browser lays it out (useTagSize), for placeTags
// to place it by.
export function Tag({ id, onSize, forget = false, ...rest }: TagProps) {
  return <div ref={useTagSize(id, onSize, forget)} {...rest} />;
}
