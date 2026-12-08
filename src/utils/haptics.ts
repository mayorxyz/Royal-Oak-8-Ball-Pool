type HapticIntensity = 'light' | 'medium' | 'heavy';

interface CapacitorHapticsPlugin {
  impact?: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
  notification?: (opts: { type: 'SUCCESS' | 'WARNING' | 'ERROR' }) => Promise<void>;
}

function getCapacitorHaptics(): CapacitorHapticsPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as {
    Capacitor?: { Plugins?: { Haptics?: CapacitorHapticsPlugin } };
  }).Capacitor;
  return cap?.Plugins?.Haptics ?? null;
}

export function triggerHaptic(
  intensity: HapticIntensity,
  enabled: boolean
): void {
  if (!enabled || typeof window === 'undefined') return;

  const capHaptics = getCapacitorHaptics();
  if (capHaptics?.impact) {
    const style =
      intensity === 'heavy' ? 'HEAVY' : intensity === 'medium' ? 'MEDIUM' : 'LIGHT';
    capHaptics.impact({ style }).catch(() => {});
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const duration = intensity === 'heavy' ? 28 : intensity === 'medium' ? 16 : 8;
    try {
      navigator.vibrate(duration);
    } catch {
      // Ignore if blocked by browser policy
    }
  }
}
