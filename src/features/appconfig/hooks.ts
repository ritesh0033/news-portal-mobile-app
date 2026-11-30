import { useQuery } from '@tanstack/react-query';
import * as api from './api';

export const appConfigKeys = {
  all: () => ['app-config'] as const,
};

/** Force-update / maintenance info. The server caches it for 5 minutes, so do we. */
export function useAppConfig() {
  return useQuery({
    queryKey: appConfigKeys.all(),
    queryFn: ({ signal }) => api.getAppConfig(signal),
    staleTime: 5 * 60_000,
    // The gate must never block reading: a failure just means "no gate".
    retry: 1,
  });
}
