#!/bin/zsh
cd "${0:A:h}" || exit 1
exec ./runtime/Contents/Home/bin/java -jar discharge-lamps.jar -offline
