// The iPhone/iPad and Android apps (Capacitor): the game's own build inside a native app, with nothing
// fetched from a server. How to build, test and send it to the stores: docs/apps.md.
import type { CapacitorConfig } from '@capacitor/cli';

const SKY = '#bfe8ff'; // behind the game while it starts (index.html's theme colour)

const config: CapacitorConfig = {
  appId: 'org.puzzel.klimaatkanjers',
  appName: 'Klimaatkanjers',
  webDir: 'dist',
  backgroundColor: SKY,
  ios: {
    contentInset: 'never',
    backgroundColor: SKY,
  },
  android: {
    backgroundColor: SKY,
  },
  plugins: {
    // The splash stays until the game has drawn (src/native.ts hides it).
    SplashScreen: { launchAutoHide: false, backgroundColor: SKY, showSpinner: false },
  },
};

export default config;
