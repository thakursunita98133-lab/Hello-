import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.reachpulsestudio.app',
  appName: 'ReachPulse Studio',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
