import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'nl.klimaatkanjers.app',
  appName: 'Klimaatkanjers',
  webDir: 'dist',
  ios: {
    contentInset: 'never',
    backgroundColor: '#bfe8ff',
  },
};

export default config;
