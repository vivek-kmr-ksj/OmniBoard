#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export HOST=127.0.0.1 OMNI_DESKTOP=1
# Reuse a running desktop workspace so its browser storage stays on the same origin.
free_port=""
for candidate in 4187 4186 4188 4189 4190 4191; do
  address="http://$HOST:$candidate"
  if curl -fsS --max-time 1 "$address/api/desktop-labs" 2>/dev/null | grep -q '"desktop":true,"workspaceVersion":10'; then
    open "$address/#overview"
    exit
  fi
  if [[ -z "$free_port" ]] && ! curl -s --max-time 1 "$address/" >/dev/null 2>&1; then
    free_port=$candidate
  fi
done
if [[ -z "$free_port" ]]; then
  echo "OmniBoard could not find an available local port."
  exit 1
fi
export PORT=$free_port
url="http://127.0.0.1:$PORT"
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0]) >= 24 ? 0 : 1)' 2>/dev/null; then
  echo "Install Node.js 24 or later, then open this launcher again."
  read -k 1
  exit 1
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
echo "OmniBoard could not start on port $PORT."
exit 1
