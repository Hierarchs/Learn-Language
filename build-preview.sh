#!/bin/bash
# Side-by-side test install. Keep the preview key separate from production.
set -euo pipefail
cd "$(dirname "$0")"
sdk=${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}
tools=${BUILD_TOOLS:-"$sdk/build-tools/34.0.0"}
jar=${ANDROID_JAR:-"$sdk/platforms/android-34/android.jar"}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/classes" out
sed -e 's/package="com.josh.kotonoha"/package="com.josh.kotonoha.trails"/' \
    -e 's/android:name="\./android:name="com.josh.kotonoha./g' \
    -e 's/label="Kotonoha"/label="Kotonoha Trails"/' \
    -e 's/scheme="kotonoha"/scheme="kotonoha-trails"/' AndroidManifest.xml >"$tmp/AndroidManifest.xml"
cp src/com/josh/kotonoha/*.java "$tmp/"
sed -i 's|kotonoha://back|kotonoha-trails://back|g' "$tmp/ChatGpt.java"
"$tools/aapt" package -f -0 arsc -M "$tmp/AndroidManifest.xml" -S res -A assets -I "$jar" -F "$tmp/app.apk"
compiler=(javac)
if [[ -n "${ECJ_JAR:-}" ]]; then compiler=(java -jar "$ECJ_JAR" -proc:none); fi
"${compiler[@]}" -nowarn -source 8 -target 8 -bootclasspath "$jar" -d "$tmp/classes" "$tmp/"*.java
"$tools/d8" --min-api 26 --lib "$jar" --output "$tmp" "$tmp/classes/com/josh/kotonoha/"*.class
(cd "$tmp" && "$tools/aapt" add app.apk classes.dex >/dev/null)
"$tools/zipalign" -f -p 4 "$tmp/app.apk" "$tmp/aligned.apk"
key=trails-preview.keystore
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storepass android -alias preview -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Kotonoha Trails Preview"
fi
apk=out/Kotonoha-Trails.apk
"$tools/apksigner" sign --ks "$key" --ks-pass pass:android --out "$apk" "$tmp/aligned.apk"
"$tools/apksigner" verify --verbose "$apk"
echo "Built $apk"
