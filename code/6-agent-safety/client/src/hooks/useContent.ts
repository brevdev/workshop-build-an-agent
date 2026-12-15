import { api } from '../api/client';
import type { ContentResponse } from '../api/types';
import { useFetchOnce } from './useFetchOnce';

// useFetchOnce, as blocky-bits wrote it, fetches lists: the content is a list of one.
const fetchContent = () => api.content().then((content) => [content]);

// The blocks and their order, GET /api/content, fetched once: null until they are in, or when the
// fetch failed, which `error` says.
export function useContent(): { content: ContentResponse | null; error: Error | null } {
  const { data, error } = useFetchOnce(fetchContent);
  return { content: data[0] ?? null, error };
}
