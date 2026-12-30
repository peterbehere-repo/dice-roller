# Dice Table — Android app

A WebView wrapper around the Dice Roller web app (`../index.html` + `../vendor/`), packaged as a signed APK.

- **Source:** `app/src/main/` (manifest, `MainActivity.java`, icon, `assets/`)
- **APK:** `build/DiceTable.apk` (also copied to `/rool-drive/Dice Table 1.2.28.apk`)
- **Rebuild:** `./build.sh` (syncs `../index.html` and `../vendor/*` into assets, rebuilds, signs with `debug.keystore`)

## How it works
- `MainActivity` starts a loopback HTTP server on 127.0.0.1 serving the APK assets and loads `http://127.0.0.1:<port>/index.html` in a fullscreen WebView. A loopback server is required instead of `file://` because the app uses ES modules, which `file://` blocks.
- Fullscreen immersive (system bars hidden), landscape-sensor orientation, screen kept on, JS + DOM storage enabled, autoplay allowed.
- No network access beyond loopback; works fully offline.

## Toolchain
JDK 17 + Android cmdline-tools (`platforms;android-34`, `build-tools;34.0.0`), installed under `/tmp/android/` (see `../bootstrap.sh`). No Gradle: built directly with aapt2, javac, d8, zipalign, apksigner.

## Install
Copy the APK to an Android phone and open it (allow "install unknown apps" for the file manager), or `adb install "Dice Table 1.2.28.apk"`.
