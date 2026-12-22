#!/bin/bash
# Builds Kotonoha.apk. On Ubuntu: sudo apt install default-jdk aapt apksigner zipalign dalvik-exchange libandroid-23-java
set -e; cd "$(dirname "$0")"
J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/classes
aapt package -f -0 arsc -M AndroidManifest.xml -S res -A assets -I $J -F out/a.apk
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/classes src/com/josh/kotonoha/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=out/classes.dex out/classes
(cd out && aapt add a.apk classes.dex >/dev/null)
[ -f signing.keystore ] || keytool -genkeypair -keystore signing.keystore -storepass kotonoha -alias k -keyalg RSA -keysize 2048 -validity 20000 -dname CN=Kotonoha
zipalign -f -p 4 out/a.apk out/b.apk
apksigner sign --ks signing.keystore --ks-pass pass:kotonoha --min-sdk-version 26 --out Kotonoha.apk out/b.apk
echo Built Kotonoha.apk
