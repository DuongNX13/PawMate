import { createClient } from '@supabase/supabase-js';

import { type AppConfig } from '../config/env';

/** Uploads of 5 MB finish well inside this; a silent service must not hold a request. */
const REQUEST_TIMEOUT_MS = 12_000;

const fetchWithTimeout =
  (timeoutMs: number): typeof fetch =>
  (input, init) => {
    const timeout = AbortSignal.timeout(timeoutMs);
    return fetch(input, {
      ...init,
      signal: init?.signal
        ? AbortSignal.any([init.signal, timeout])
        : timeout,
    });
  };

export const createSupabaseAdminClient = (
  config: AppConfig,
  timeoutMs = REQUEST_TIMEOUT_MS,
) => {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    return undefined;
  }

  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    global: { fetch: fetchWithTimeout(timeoutMs) },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
};
