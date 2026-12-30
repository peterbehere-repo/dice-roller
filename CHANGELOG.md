# Changelog — Dice Table

The version number is fixed at **1.2.28** for app and APK builds. Changes are logged here instead; each APK build increments Android `versionCode` so it installs as an update over the previous one (versionCode 6 = current).

## Unreleased (version string 1.2.28, versionCode 9)
- 6 built-in table-hit sounds (Classic, Wood, Glass, Metal, Dog bark, Cat meow; Felt removed) plus a Custom option: every bounce gets its own random pitch (~±2 semitones) for sampled sounds too, and any sample is clipped to 1 second per bounce: upload any audio file, stored on-device and remembered with configs; Dog and Cat use real recorded samples (bundled, CC BY-SA — see CREDITS.md) with synth fallback with a preview on tap; saved in named configurations and remember-last. (versionCode 15)
- iOS port (Xcode project in `ios/`, same web app in a WKWebView shell, offline via `dicetable://app/`). Needs a Mac to compile/sign — no .ipa built here.
- Custom dice selection: a Custom button beside Count toggles mixed sets — each tap on a die type adds one of it (up to 10; d100 only alone), a count badge shows on each chosen die, and removable tags (e.g. 3× d6) list the selection. Rolls and history labels show the mix (e.g. 3d6 + 1d20). Saved with configurations and remember-last.
- App starts with the bottom menu sheet lowered to a 64px strip, showing only the title and version number; drag the handle up to open the controls.
- Configurations auto-save: no Save tap needed after edits — the active named configuration updates live, and the camera view (orbit position, zoom and target) is part of the saved configuration and of remember-last.
- Android app: configurations panel — save named configurations (die type, count, edges, size, weight, gravity, momentum), load, delete; last-used setup remembered across restarts.
- Android app: follows device orientation (`fullSensor`) instead of being locked to landscape.
- Android app: standalone build — assets served to the WebView from inside the APK via request interception, no localhost server, no INTERNET permission, blocked network loads, fully offline.
- Android app: initial APK of the Dice Roller v1.2.28 web app (WebView wrapper, fullscreen, screen kept on).
