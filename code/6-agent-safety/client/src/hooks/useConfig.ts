import { api } from '../api/client';
import type { ConfigResponse } from '../api/types';
import { useFetchOnce } from './useFetchOnce';

// useFetchOnce, as blocky-bits wrote it, fetches lists: the config is a list of one.
const fetchConfig = () => api.config().then((config) => [config]);

// The kiosk's settings, GET /api/config, fetched once: null until they are in, or when the fetch
// failed, which `error` says.
export function useConfig(): { config: ConfigResponse | null; error: Error | null } {
  const { data, error } = useFetchOnce(fetchConfig);
  return { config: data[0] ?? null, error };
}
