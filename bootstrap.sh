#!/bin/bash
# Dice Roller recovery script - run after a VM wipe.
# Toolchain: node/pnpm preinstalled on the Rool VM; nothing to apt/pip install.
# Project checkout: /rool-drive/projects/dice-roller (durable, this folder).
# Working copy for quick iteration: cp -r to /scratch if convenient, or work here directly.
set -e
cd "$(dirname "$0")"
[ -d node_modules ] || pnpm install --offline 2>/dev/null || pnpm install
# Physics regression test (no browser needed):
node phys-test.mjs
echo "Recovery complete. Deploy: git push origin main (token embedded in remote URL)."

# Android app toolchain (ephemeral /tmp, redo after wipe):
# mkdir -p /tmp/android && cd /tmp/android
# curl -sL -O https://github.com/adoptium/temurin17-binaries/releases/download/jdk-17.0.13%2B11/OpenJDK17U-jdk_x64_linux_hotspot_17.0.13_11.tar.gz && tar xzf OpenJDK17U-jdk_x64_linux_hotspot_17.0.13_11.tar.gz
# curl -sL -O https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip && unzip -q commandlinetools-linux-11076708_latest.zip
# mkdir -p sdk/cmdline-tools && cp -r cmdline-tools sdk/cmdline-tools/latest
# JAVA_HOME=/tmp/android/jdk-17.0.13+11 PATH=/tmp/android/jdk-17.0.13+11/bin:$PATH sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=/tmp/android/sdk --licenses
# ... sdkmanager --sdk_root=/tmp/android/sdk "platforms;android-34" "build-tools;34.0.0"
# cd /rool-drive/projects/dice-roller/android && ./build.sh
