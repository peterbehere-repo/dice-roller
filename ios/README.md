# Dice Table — iOS

Same web app as the Android build, wrapped in a native `WKWebView` shell.

- **Offline, no network:** `index.html` + `vendor/` are copied into the app bundle under
  `DiceTable/www/` and served by a `WKURLSchemeHandler` on the virtual origin
  `dicetable://app/`. The app has no networking code and blocks navigation anywhere else.
- **Orientation:** follows the phone (`UIInterfaceOrientationMask.all`).
- **Same features:** custom mixed dice, auto-saved configurations (incl. camera), remember-last,
  menu sheet starting collapsed — all from the shared `index.html`.

## Build

The iOS app must be compiled on a Mac with Xcode (β). There is no iOS toolchain on the Rool
Machine, so no `.ipa` is produced here.

On a Mac:

```bash
ios/build.sh                      # syncs index.html + vendor, bumps the build number, archives
# or: open ios/DiceTable.xcodeproj in Xcode, set your signing team, and press Run
```

Requirements: Xcode 15+, iOS 15+ deployment target, bundle id `com.rool.dicetable`.
Set `DEVELOPMENT_TEAM` in Xcode (Signing & Capabilities) to build for a device.

## Files

| File | Purpose |
| --- | --- |
| `DiceTable/AppDelegate.swift` | App entry point, hosts the view controller |
| `DiceTable/ViewController.swift` | `WKWebView` shell + `AssetSchemeHandler` serving `www/` |
| `DiceTable/www/` | Bundled web app (synced from `../index.html` and `../vendor/`) |
| `DiceTable/Info.plist` | Orientation, version (1.2.28), fullscreen status bar |
| `build.sh` | Sync + archive script |
