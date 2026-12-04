// What only the app (Capacitor, iOS and Android) does; on the web none of this loads. docs/apps.md.
//
// - The splash screen stays until the game has drawn its first screen.
// - Android's back button closes what is open (it presses the top ✕ on screen, the way every screen and box
//   is left) and never leaves the game: a child who taps back once too often stays where they were.

import { Capacitor } from '@capacitor/core';

/** The ✕ a player would press to leave what is open now: the last one on screen that can be seen. */
function topClose(): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>('button')].filter((b) => b.textContent?.trim() === '✕');
  for (let i = all.length - 1; i >= 0; i--) {
    const r = all[i].getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(all[i]).visibility !== 'hidden') return all[i];
  }
  return null;
}

export async function startNative(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const [{ SplashScreen }, { App }] = await Promise.all([import('@capacitor/splash-screen'), import('@capacitor/app')]);
  requestAnimationFrame(() => requestAnimationFrame(() => void SplashScreen.hide({ fadeOutDuration: 250 })));
  if (Capacitor.getPlatform() === 'android') void App.addListener('backButton', () => topClose()?.click());
}
