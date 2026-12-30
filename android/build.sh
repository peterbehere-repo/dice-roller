#!/usr/bin/env bash
# Rebuild and sign the Dice Table Android APK.
# Requires JDK 17 and Android cmdline-tools (platforms;android-34, build-tools;34.0.0).
# Toolchain locations in this machine (ephemeral, see bootstrap.sh):
#   JAVA_HOME=/tmp/android/jdk-17.0.13+11
#   SDK=/tmp/android/sdk
set -euo pipefail
export JAVA_HOME="${JAVA_HOME:-/tmp/android/jdk-17.0.13+11}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_SDK:-/tmp/android/sdk}"
BT="$SDK/build-tools/34.0.0"
AJ="$SDK/platforms/android-34/android.jar"
P="$(cd "$(dirname "$0")" && pwd)"
A="$P/app/src/main"

# Sync the web app into assets (prod index.html + vendor)
cp "$P/../index.html" "$A/assets/index.html"
mkdir -p "$A/assets/vendor/sounds"
cp "$P/../vendor/sounds/"*.mp3 "$A/assets/vendor/sounds/"
cp "$P/../vendor/three.module.js" "$P/../vendor/cannon-es.js" "$P/../vendor/OrbitControls.js" "$A/assets/vendor/"

cd "$P"
rm -rf build; mkdir -p build/gen build/classes build/res
"$BT/aapt2" compile --dir "$A/res" -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$AJ" --manifest "$A/AndroidManifest.xml" -A "$A/assets" \
  --java build/gen --min-sdk-version 24 --target-sdk-version 34 build/res.zip
javac -classpath "$AJ" -d build/classes build/gen/com/rool/dicetable/R.java "$A/java/com/rool/dicetable/MainActivity.java"
"$BT/d8" --lib "$AJ" --min-api 24 --output build/classes build/classes/com/rool/dicetable/*.class
(cd build/classes && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
if [ ! -f debug.keystore ]; then
  keytool -genkeypair -keystore debug.keystore -alias dicetable -storepass android -keypass android \
    -dname "CN=Dice Table" -keyalg RSA -keysize 2048 -validity 10000
fi
"$BT/apksigner" sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out "build/DiceTable.apk" build/aligned.apk
"$BT/apksigner" verify "build/DiceTable.apk"
echo "Built $P/build/DiceTable.apk"
