interface CapacitorConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    androidScheme?: string;
  };
}

const config: CapacitorConfig = {
  appId: 'com.royaloak.pool',
  appName: 'Royal Oak 8-Ball',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
