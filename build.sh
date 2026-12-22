#!/bin/bash
# Build either Kotonoha or the separately signed Trails package.
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}
tools=${BUILD_TOOLS:-"$sdk/build-tools/37.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-37.2/android.jar"}
if [[ ! -x "$tools/aapt2" || ! -f "$jar" ]]; then
  echo 'Set ANDROID_HOME and install platforms;android-37.2 and build-tools;37.0.0.' >&2
  exit 1
fi
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" out
cp src/com/josh/kotonoha/*.java "$tmp/"
case "${1:-}" in
  --trails)
    if [[ ! -f assets/trails.js ]]; then
      echo "Switch to feature/kotonoha-trails to build the Trails package." >&2
      exit 1
    fi
    key=trails-preview.keystore
    apk=out/Kotonoha-Trails.apk
    alias_name=preview
    password=android
    identity="Kotonoha Trails Preview"
    sed -e 's/package="com.josh.kotonoha"/package="com.josh.kotonoha.trails"/' \
        -e 's/android:name="\./android:name="com.josh.kotonoha./g' \
        -e 's/label="Kotonoha"/label="Kotonoha Trails"/' \
        -e 's/scheme="kotonoha"/scheme="kotonoha-trails"/' AndroidManifest.xml >"$tmp/AndroidManifest.xml"
    sed -i 's|kotonoha://back|kotonoha-trails://back|g' "$tmp/ChatGpt.java"
    ;;
  "")
    key=signing.keystore
    apk=out/Kotonoha.apk
    alias_name=k
    password=kotonoha
    identity=Kotonoha
    cp AndroidManifest.xml "$tmp/"
    ;;
  *) echo "Usage: bash build.sh [--trails]" >&2; exit 2 ;;
esac
"$tools/aapt2" compile --dir res -o "$tmp/res.zip"
"$tools/aapt2" link -I "$jar" --manifest "$tmp/AndroidManifest.xml" -A assets -o "$tmp/app.apk" "$tmp/res.zip"
compiler=(javac)
if [[ -n "${ECJ_JAR:-}" ]]; then compiler=(java -jar "$ECJ_JAR" -proc:none); fi
"${compiler[@]}" -nowarn -source 8 -target 8 -bootclasspath "$jar:$tools/core-lambda-stubs.jar" -d "$tmp/classes" "$tmp/"*.java
"$tools/d8" --min-api 26 --lib "$jar" --output "$tmp" "$tmp/classes/com/josh/kotonoha/"*.class
zip -qj "$tmp/app.apk" "$tmp/classes.dex"
"$tools/zipalign" -f -P 16 4 "$tmp/app.apk" "$tmp/aligned.apk"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storepass "$password" -alias "$alias_name" -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=$identity"
fi
"$tools/apksigner" sign --ks "$key" --ks-pass "pass:$password" --v4-signing-enabled false --out "$apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
echo "Built $apk"
