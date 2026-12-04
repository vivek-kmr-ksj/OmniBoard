#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export HOST=127.0.0.1 OMNI_DESKTOP=1
# An older OmniBoard server may still be open on the original port.
for candidate in 4186 4187 4188 4189 4190 4191; do
  export PORT=$candidate
  if ! curl -fsS --max-time 1 "http://$HOST:$PORT/" >/dev/null 2>&1; then break; fi
  if curl -fsS "http://$HOST:$PORT/api/desktop-labs" 2>/dev/null | grep -q '"desktop":true,"workspaceVersion":10'; then break; fi
done
url="http://127.0.0.1:$PORT"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' 2>/dev/null; then
  echo "Install Node.js 24 or later, then open this launcher again."
  read -k 1
  exit 1
fi
if curl -fsS "$url/sw.js" 2>/dev/null | grep -q 'omniboard-classroom-3'; then
  open "$url/#overview"
  exit
fi
node server/main.js &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null' EXIT
for attempt in {1..80}; do
  kill -0 "$server_pid" 2>/dev/null || exit 1
  if curl -fsS "$url/sw.js" 2>/dev/null | grep -q 'omniboard-classroom-3'; then
    open "$url/#overview"
    wait "$server_pid"
    exit
  fi
  sleep 0.1
done
echo 'OmniBoard could not start on port 4186.'
exit 1
