import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kupakralligi.game',
  appName: 'Kupa Krallığı',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    Haptics: {},
    CapacitorUpdater: {
      autoUpdate: false,
      statsUrl: '',
      responseTimeout: 120,
    },
  },
};

export default config;
