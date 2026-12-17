/**
 * Developer tools (unlock/lock all, economy debug, pacing simulator) are
 * excluded from production builds and only enabled during local development
 * when VITE_ENABLE_DEV_TOOLS=true is explicitly set.
 */
const metaEnv = (import.meta as unknown as { env?: { DEV?: boolean; VITE_ENABLE_DEV_TOOLS?: string } }).env;

export const DEV_MODE_ENABLED: boolean = Boolean(
  metaEnv?.DEV && metaEnv?.VITE_ENABLE_DEV_TOOLS === 'true'
);
