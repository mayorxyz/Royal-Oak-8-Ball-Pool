/**
 * Developer tools (unlock/lock all, economy debug, pacing simulator) are
 * excluded from production builds and only enabled during local development
 * when VITE_ENABLE_DEV_TOOLS=true is explicitly set.
 */
export const DEV_MODE_ENABLED: boolean = Boolean(
  import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true'
);
