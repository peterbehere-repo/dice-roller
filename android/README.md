# Dice Table — Android app

A WebView wrapper around the Dice Roller web app (`../index.html` + `../vendor/`), packaged as a signed APK.

- **Source:** `app/src/main/` (manifest, `MainActivity.java`, icon, `assets/`)
- **APK:** `build/DiceTable.apk` (also copied to `/rool-drive/Dice Table 1.2.28.apk`)
- **Rebuild:** `./build.sh` (syncs `../index.html` and `../vendor/*` into assets, rebuilds, signs with `debug.keystore`)

## How it works
- `MainActivity` serves the APK assets to the WebView by request interception (`shouldInterceptRequest`) on a virtual origin, `https://appassets.androidplatform.net/index.html`. No server socket, no WebView `file://` access, and it works offline because ES modules load fine from the intercepted https origin.
- Fullscreen immersive (system bars hidden), landscape-sensor orientation, screen kept on, JS + DOM storage enabled, autoplay allowed.
- No `INTERNET` permission and `setBlockNetworkLoads(true)`: the WebView cannot reach any real network; all navigation outside the virtual origin is blocked. Fully self-contained: all code, JS libraries and assets are inside the APK.

## Toolchain
JDK 17 + Android cmdline-tools (`platforms;android-34`, `build-tools;34.0.0`), installed under `/tmp/android/` (see `../bootstrap.sh`). No Gradle: built directly with aapt2, javac, d8, zipalign, apksigner.

## Install
Copy the APK to an Android phone and open it (allow "install unknown apps" for the file manager), or `adb install "Dice Table 1.2.28.apk"`.
