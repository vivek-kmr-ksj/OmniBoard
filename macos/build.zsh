#!/bin/zsh
# Build on macOS. Pass an extracted official Node 24 macOS arm64 distribution.
set -eu
root=${0:A:h:h}
runtime=${1:A}
out=${2:A}
[[ -x "$runtime/bin/node" && -f "$runtime/LICENSE" && ! -e "$out" ]]
contents="$out/Contents"
assets="$contents/Resources"
mkdir -p "$contents/MacOS" "$assets/runtime"
xcrun clang -fobjc-arc -arch arm64 -mmacosx-version-min=13.5 -framework Cocoa "$root/macos/TeacherLauncher.m" -o "$contents/MacOS/OmniBoardTeacher"
cp "$runtime/bin/node" "$assets/runtime/node"
cp "$runtime/LICENSE" "$assets/runtime/LICENSE"
cp "$root/package.json" "$root/package-lock.json" "$assets/"
(cd "$assets" && PATH="$runtime/bin:$PATH" "$runtime/bin/npm" ci --omit=dev --ignore-scripts)
rsync -a --exclude='.DS_Store' --exclude='/classes.js' --exclude='/exams.js' --exclude='/media-session.js' --exclude='calc-gpa.html' "$root/public/" "$assets/public/"
rsync -a --exclude='rooms.js' --exclude='live.js' --exclude='exams.js' "$root/server/" "$assets/server/"
rsync -a --exclude='.DS_Store' --exclude='*.command' "$root/Legacy Labs/" "$assets/Legacy Labs/"
cat > "$contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>OmniBoard Teacher</string>
<key>CFBundleIdentifier</key><string>org.omniboard.teacher</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleExecutable</key><string>OmniBoardTeacher</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleIconFile</key><string>Board.icns</string>
<key>LSMinimumSystemVersion</key><string>13.5</string>
</dict></plist>
PLIST
python3 - "$root/public/icon-512.png" "$assets/Board.icns" <<'PYICON'
import struct, sys
from pathlib import Path
png = Path(sys.argv[1]).read_bytes()
entry = b'ic09' + struct.pack('>I', 8 + len(png)) + png
Path(sys.argv[2]).write_bytes(b'icns' + struct.pack('>I', 8 + len(entry)) + entry)
PYICON
xattr -dr com.apple.FinderInfo "$out"
codesign --force --sign - "$out"
codesign --verify "$out"
