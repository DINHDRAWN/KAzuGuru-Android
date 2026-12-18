# KAzuGuru for Android

The Android app of KAzuGuru, a private study app. It is the web app of the main KAzuGuru project, packed with [Capacitor](https://capacitorjs.com): its screens are inside the app, so it opens offline from the start, and it syncs with your KAzuGuru server when it reaches it.

Everything the app does lives in the main project (`kazuguru`). This repository has only the Android shell:

| Path | What it is |
|---|---|
| `android/` | The Android project (Gradle), made by Capacitor. App id `app.kazuguru`. |
| `capacitor.config.json` | Where the web app comes from: `webDir`, the main project's `app/dist`. |
| `scripts/build.ts` | Builds the web app in the main project, copies it in, builds the app file. |
| `scripts/icons.ts` | Renders the launcher icons and splash screens from the main project's `design/icons/icon.svg`. |

## Needs

- Node.js 24 or newer
- The main project next to this folder (`../kazuguru-v8/kazuguru`), with `npm install` done there. Set `KAZUGURU_DIR` if it is somewhere else.
- [Android Studio](https://developer.android.com/studio). On its first start, let it download the standard SDK. The build uses its Java and the SDK (or `JAVA_HOME` and `ANDROID_HOME`, if set).

## Build

```
npm install
npm run build
```

The app file is `dist/KAzuGuru-<version>.apk`; the version is the build time, for example `2026.12.18-2114`. Build it again after every change to the main project, so the app has the new version. The phone shows the installed version under Settings › Apps › KAzuGuru.

`npm run icons` renders the icons and splash screens again, for example after a new app icon.

## Install on the phone

1. Install **Tailscale** from the Play Store, log in with the same account as your server, and switch it on.
2. Copy the newest `KAzuGuru-<version>.apk` to the phone (USB, "File transfer", into Downloads), open it in the **Files** app, and allow installing from that app when asked.
3. Open KAzuGuru and enter the **Server** address, for example `https://<computer>.<tailnet>.ts.net`, then your login and password.

The server must allow the app: by default it accepts calls from the Android app's origin (`https://localhost`, setting `APP_ORIGINS` in the main project). The app logs in with a token instead of a cookie.

## Not yet

- An iPhone app: it needs a Mac with Xcode (`npx cap add ios`).
- A Play Store release: it needs a signed release build and a Google Play developer account.
