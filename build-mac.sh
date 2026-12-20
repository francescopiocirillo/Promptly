#!/bin/sh
set -eu
cd "$(dirname "$0")"
export MACOSX_DEPLOYMENT_TARGET=12.0
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$PWD/src-tauri/target}"
cargo build --manifest-path src-tauri/Cargo.toml --release --locked
app="${OUTPUT_DIR:-$PWD/dist}/Promptly.app"
bundle="$app/Contents"
mkdir -p "$bundle/MacOS" "$bundle/Resources"
install -m 755 "$CARGO_TARGET_DIR/release/promptly" "$bundle/MacOS/Promptly"
cp src-tauri/icons/icon.icns "$bundle/Resources/AppIcon.icns"
cat > "$bundle/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Promptly</string>
<key>CFBundleName</key><string>Promptly</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIdentifier</key><string>it.promptly.mac</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundleShortVersionString</key><string>1.2.1</string>
<key>CFBundleVersion</key><string>6</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>

<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
codesign --force --sign - --identifier it.promptly.mac "$app"
codesign --verify --strict "$app"
