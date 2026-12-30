#!/usr/bin/env bash
# Sync the web app into the iOS bundle and build DiceTable.
# Requires macOS with Xcode (xcodebuild). On a Mac you can also just open
# DiceTable.xcodeproj in Xcode and press Run.
set -euo pipefail
P="$(cd "$(dirname "$0")" && pwd)"
W="$P/DiceTable/www"

mkdir -p "$W/vendor"
cp "$P/../index.html" "$W/index.html"
mkdir -p "$W/vendor/sounds"
cp "$P/../vendor/sounds/"*.mp3 "$W/vendor/sounds/"
cp "$P/../vendor/three.module.js" "$P/../vendor/cannon-es.js" "$P/../vendor/OrbitControls.js" "$W/vendor/"

# Bump the build number (CFBundleVersion) so installs update over old builds
# while the display version stays 1.2.28.
PLIST="$P/DiceTable/Info.plist"
CUR=$(/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" "$PLIST" 2>/dev/null || echo 0)
NEXT=$((CUR + 1))
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $NEXT" "$PLIST"
echo "Build number -> $NEXT"

cd "$P"
xcodebuild -project DiceTable.xcodeproj -scheme DiceTable -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/DiceTable.xcarchive archive
echo "Archive at $P/build/DiceTable.xcarchive — open in Xcode Organizer to export a signed IPA."
