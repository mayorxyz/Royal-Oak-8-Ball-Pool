import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.royaloak.pool',
  appName: 'Royal Oak 8-Ball Pool',
  webDir: 'dist',
  backgroundColor: '#0B172A',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B172A',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      launchAutoHide: true,
      backgroundColor: '#0B172A',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: true,
    },
  },
};

export default config;
