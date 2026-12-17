import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

let firstTapRequested = false;

export function isNativeCapacitor(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function lockLandscapeOrientation(): Promise<void> {
  if (typeof window === 'undefined') return;

  try {
    if (isNativeCapacitor()) {
      await ScreenOrientation.lock({ orientation: 'landscape' });
      return;
    }
  } catch {
    // Fallback to Web Screen Orientation API below
  }

  try {
    const screenOrientation = window.screen?.orientation as
      | (ScreenOrientation & { lock?: (orientation: string) => Promise<void> })
      | undefined;
    if (screenOrientation?.lock) {
      await screenOrientation.lock('landscape');
    }
  } catch {
    // Web orientation lock requires fullscreen or supported mobile browser
  }
}

export async function requestFullscreenWeb(): Promise<void> {
  if (typeof document === 'undefined' || isNativeCapacitor()) return;
  try {
    if (document.fullscreenElement) return;
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
  } catch {
    // Fullscreen can be blocked in desktop/iframe contexts; fail silently
  }
}

export async function hideNativeSystemBars(): Promise<void> {
  if (!isNativeCapacitor()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.hide();
  } catch {
    // Ignore on unsupported devices
  }
}

export async function hideNativeSplash(): Promise<void> {
  if (!isNativeCapacitor()) return;
  try {
    await SplashScreen.hide({ fadeOutDuration: 250 });
  } catch {
    // Ignore on unsupported devices
  }
}

export async function initPlatformOnStart(): Promise<void> {
  await hideNativeSystemBars();
  await lockLandscapeOrientation();
  await hideNativeSplash();
}

export async function handleFirstUserInteraction(): Promise<void> {
  if (firstTapRequested) return;
  firstTapRequested = true;
  await requestFullscreenWeb();
  await lockLandscapeOrientation();
  await hideNativeSystemBars();
}

export function registerAndroidBackHandler(onBack: () => void): () => void {
  let removeCapListener: (() => void) | undefined;

  if (isNativeCapacitor()) {
    CapApp.addListener('backButton', () => {
      onBack();
    })
      .then((handle) => {
        removeCapListener = () => {
          void handle.remove();
        };
      })
      .catch(() => {});
  }

  const onPopState = () => {
    onBack();
  };
  window.addEventListener('popstate', onPopState);

  return () => {
    removeCapListener?.();
    window.removeEventListener('popstate', onPopState);
  };
}

export function registerAppStateListener(
  onStateChange: (isActive: boolean) => void
): () => void {
  let removeCapListener: (() => void) | undefined;

  if (isNativeCapacitor()) {
    CapApp.addListener('appStateChange', ({ isActive }) => {
      onStateChange(isActive);
    })
      .then((handle) => {
        removeCapListener = () => {
          void handle.remove();
        };
      })
      .catch(() => {});
  }

  return () => {
    removeCapListener?.();
  };
}

export async function exitNativeApp(): Promise<void> {
  if (!isNativeCapacitor()) return;
  try {
    await CapApp.exitApp();
  } catch {
    // Ignore
  }
}
