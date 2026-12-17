import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.toanlyhoa.tuanhoanrgb',
  appName: 'Toán Lý Hóa RGB',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#050816',
    allowMixedContent: false,
  },
  plugins: {
    CapacitorUpdater: {
      // Self-hosted free OTA updates controlled by src/utils/otaUpdater.ts
      autoUpdate: false,
      statsUrl: '',
    },
  },
};

export default config;
