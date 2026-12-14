# Hako mobile

React Native app for Android and iOS, built with Expo (SDK 58) and Expo Router. It talks to a Hako server only through `@hako/sdk`.

## Running it

The quickest way onto an Android phone, with nothing installed: GitHub Actions builds an APK for every pull request that touches the app (workflow "Mobile APK", or run it by hand from the Actions tab). Download the `hako-android-apk` artifact from the run, unzip it on the phone and open `app-release.apk` (allow installing from that app when Android asks). It is signed with Expo's debug key, so it installs by hand but isn't for the Play Store.

For development, the same run also uploads `hako-android-debug-apk`. Install it once, connect the phone by USB, run `pnpm dev` and `pnpm --filter @hako/mobile phone` (forwards the phone's ports 8081 and 3000 to your computer, then starts Metro), and sign in to `http://localhost:3000`: the app loads its JavaScript from your computer with fast refresh. Run it again after reconnecting the cable.

To build it yourself (on Windows the native build fails while the repo path makes object files pass 260 characters: enable long paths and use a newer ninja, or use the CI APKs):

Needs a development build: single sign-on returns to the app through the `hako://` scheme, which Expo Go doesn't register.

```bash
pnpm --filter @hako/mobile android   # builds and installs on a connected Android phone or emulator (Android SDK + JDK 17)
pnpm --filter @hako/mobile ios       # same on iOS (macOS with Xcode)
pnpm --filter @hako/mobile start     # dev server for a build that is already installed
```

With Expo Go (`start`, then scan the QR code) everything but single sign-on works: sign in with email and password.

`pnpm --filter @hako/mobile bundle` bundles the JavaScript for both platforms, a quick check that Metro resolves everything.

## How it fits together

- `src/app/` holds the routes (Expo Router: default exports and its file names). Tabs: Inbox, Projects, Views, Browse, plus Search. Item, project, library and Settings are pushed screens; Move to project and Add item are native sheets (`formSheet`).
- iOS uses the system tab bar (`NativeTabs`: Liquid Glass on iOS 26, Search as its own button). Android draws a floating Material 3 Expressive toolbar with the Add item FAB beside it (`components/android-tabs.tsx`).
- Server state is TanStack Query (`src/queries/`). The session (server URL and cookies) lives in a React context and in SecureStore; there is no other global state yet.
- Colors, spacing and type come from `@hako/ui/native`, generated from the same `tokens.json` as the web. Fonts are the system's (SF Pro, Roboto).
- The session cookie is sent by the app itself (`session/session-fetch.ts`) with `expo-origin: hako://`, the origin Better Auth trusts for the app. Single sign-on opens the server's provider in the system browser through Better Auth's Expo proxy, and the server hands the session back to `hako://auth/callback`.
