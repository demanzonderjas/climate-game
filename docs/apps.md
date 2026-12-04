# The iPhone/iPad and Android apps

The same game as the website, in an app (Capacitor). The web build (`dist/`) is copied into `ios/` and `android/`:
the whole game lives on the device and the app never talks to a server. What goes into the stores (texts,
answers to every question, screenshots): `docs/store-listing.md`.

## What only the app does (`src/native.ts`)

- The splash screen (Bo on the hills, `resources/`) stays until the game has drawn its first screen.
- **Android's back button** presses the top ✕ on screen, the way every screen and box is left, and never leaves
  the game. A new screen needs nothing for it, as long as its way out is a button that shows `✕`.
- Full screen: no status bar on iOS (`Info.plist`), no status or buttons bar on Android (`MainActivity.java`; they
  slide back in with a swipe from the edge).
- **The testing tools** (jump to a job, open every island) are always there on the dev server. In a built app or
  website they stay hidden until a grown-up taps the parents box at top left, bottom left, bottom right and top
  left again within five seconds (`src/world/sim/magic.ts`); the same taps hide them again. Tap a little inside
  the rounded corners: just outside the box closes it.

## Building and trying it

Once: Xcode, Android Studio, and Java 21 for Gradle (`brew install openjdk@21`; Android Studio's own Java is too new).
`android/local.properties` says where the Android SDK is (`sdk.dir=/Users/<you>/Library/Android/sdk`) and stays
out of git; Android Studio writes it, or `npx cap add`/`sync` does.

```bash
npm run app:build     # build the web game and copy it into ios/ and android/ (npx cap sync)
npm run app:ios       # ... and open Xcode: pick a simulator or your device, press ▶
npm run app:android   # ... and open Android Studio: press ▶
```

From the command line, Android debug on a running emulator:

```bash
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug
~/Library/Android/sdk/platform-tools/adb install -r app/build/outputs/apk/debug/app-debug.apk
```

A fresh emulator often shows "System UI isn't responding" at first: tap Wait, it's the emulator, not the game. The
emulator is slow at drawing; give a screen a few seconds before judging it.

The WebView can be inspected from the Mac: in a debug build, `chrome://inspect` in Chrome (Android) or Safari's
Develop menu (iOS simulator).

**Before a release:** `npx tsx scripts/check-phone.ts <out dir>` (text over text at phone size), and the store
pictures with `npx tsx scripts/store-shots.ts` (into `store-screens/`, every island and a learning screen, NL and EN,
at each store size) and `npx tsx scripts/feature-graphic.ts` (Google's 1024×500 banner).

**Icon and splash:** `ART_RAW=<folder with bo-happy.png> npm run art:icon` (default `art-raw/`). It writes the
sources into `resources/` and runs `@capacitor/assets` for iOS and Android. Never add `--pwa`: that rewrites `public/`.

## Sending it to the stores

- **Apple:** the team is `8SKCX47WYD` (set in the Xcode project), the bundle id `org.puzzel.klimaatkanjers`. In Xcode:
  Product → Archive → Distribute App → App Store Connect. Testers first through **TestFlight**.
- **Google:** the Puzzel.org organization account (no closed test with 12 testers needed). The release bundle:
  `npm run app:bundle` makes `android/app/build/outputs/bundle/release/app-release.aab`, signed with the upload
  key. The key and its passwords live outside this repo, in `~/.gradle/gradle.properties`:

  ```properties
  KLIMAATKANJERS_UPLOAD_STORE_FILE=/Users/<you>/keys/klimaatkanjers/klimaatkanjers-upload.jks
  KLIMAATKANJERS_UPLOAD_STORE_PASSWORD=...
  KLIMAATKANJERS_UPLOAD_KEY_ALIAS=upload
  KLIMAATKANJERS_UPLOAD_KEY_PASSWORD=...
  ```

  Make the key once with `keytool -genkeypair -v -keystore ~/keys/klimaatkanjers/klimaatkanjers-upload.jks -alias
  upload -keyalg RSA -keysize 2048 -validity 10000` and keep a backup of it with its password (a password
  manager). Google signs the app for the store itself (Play App Signing): a lost upload key can be replaced
  through Play Console support, but that takes days. Without these properties the release build is unsigned.
- **Every release:** raise the version in both: Xcode (`MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in
  `ios/App/App.xcodeproj`) and `android/app/build.gradle` (`versionName` and `versionCode`; Google refuses a
  `versionCode` it has seen before).

## Keep in mind

- The game is free, without ads, purchases, accounts or anything sent anywhere. That is what lets it sit in Apple's
  Kids category and Google's Designed for Families program. **Adding any of those** (analytics, a crash reporter,
  a link out, a server call) changes the privacy label, the Data safety form and `public/privacy.html`; links out
  need a grown-up check first (Apple guideline 1.3).
- On Google Play a free app can never be made paid later.
- The app is about 30 MB, almost all pictures in `public/art/`.
