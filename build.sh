#!/bin/bash
# Сборка «Дневник оценок» без Gradle (aapt2 -> javac -> d8 -> zipalign -> apksigner).
# Keystore НЕ входит в репозиторий: положите grades.keystore рядом с этим
# скриптом, а пароль — в файл .ks-pass рядом (chmod 600). В логах пароль не печатается.
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
export JAVA_HOME="${JAVA_HOME:-$HOME/workspace/tools/jdk-17.0.21.0.2+1}"
export PATH="$JAVA_HOME/bin:$PATH"
SDK="${ANDROID_SDK:-$HOME/workspace/tools/android-sdk}"
AAPT2="$SDK/build-tools/34.0.0/aapt2"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
D8="$SDK/build-tools/34.0.0/d8"
ZIPALIGN="$SDK/build-tools/34.0.0/zipalign"
APKSIGNER="$SDK/build-tools/34.0.0/apksigner"
DIR="$ROOT/grades"
BUILD="$ROOT/work"
OUT="${OUT:-$ROOT/GradesDiary-v1.0.0.apk}"
KS="$ROOT/grades.keystore"
KS_PASS=$(cat "$ROOT/.ks-pass")
rm -rf "$BUILD"
mkdir -p "$BUILD/compiled" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex"
"$AAPT2" compile --dir "$DIR/res" -o "$BUILD/compiled.zip"
mkdir -p "$BUILD/compiled" && cd "$BUILD/compiled" && unzip -q -o ../compiled.zip && cd "$DIR"
"$AAPT2" link -o "$BUILD/base.apk" -I "$ANDROID_JAR" --manifest "$DIR/AndroidManifest.xml" --java "$BUILD/gen" "$BUILD/compiled.zip"
find "$BUILD/gen" -name "*.java" > "$BUILD/sources.txt"
find "$DIR/src" -name "*.java" >> "$BUILD/sources.txt"
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 8 -target 8 -nowarn -cp "$ANDROID_JAR" -d "$BUILD/classes" @"$BUILD/sources.txt"
"$D8" --lib "$ANDROID_JAR" --output "$BUILD/dex" $(find "$BUILD/classes" -name "*.class")
cp "$BUILD/base.apk" "$BUILD/app-unsigned.apk"
cd "$BUILD/dex" && zip -q -r ../app-unsigned.apk classes.dex && cd "$DIR"
cd "$DIR" && zip -q -0 -r "$BUILD/app-unsigned.apk" assets && cd "$DIR"
"$ZIPALIGN" -f 4 "$BUILD/app-unsigned.apk" "$BUILD/app-aligned.apk"
"$APKSIGNER" sign --ks "$KS" --ks-key-alias grades --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --out "$OUT" "$BUILD/app-aligned.apk"
"$APKSIGNER" verify --verbose --print-certs "$OUT"
"$AAPT2" dump badging "$OUT" | head -3
ls -lh "$OUT"
sha256sum "$OUT"
echo "BUILD OK"
