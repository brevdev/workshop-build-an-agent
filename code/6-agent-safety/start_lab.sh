#!/bin/bash
# The launcher tile's command for the OpenShell Lab (Module 6).
#
# The tile is `type: local-server`: the launcher hands over a port as $1 and waits for
# something to listen there. If nothing ever does, the tile waits forever. So this script
# always puts something on the port: the lab's server (python -m lab.server) when a Python
# with its packages is here, and otherwise one plain page that says what is missing.
#
# It installs nothing and changes nothing: the server sets the lab up from its page.

set -u

PORT="${1:?usage: start_lab.sh <port>}"
MODULE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$MODULE_DIR" || exit 1

# The lab's server, with the first Python that has what it needs.
for python in python3 python; do
    if command -v "$python" >/dev/null 2>&1 && "$python" -c 'import fastapi, uvicorn' >/dev/null 2>&1; then
        exec "$python" -m lab.server --port "$PORT"
    fi
done

# No Python here has them. Say so on the port, with nothing but the standard library.
for python in python3 python; do
    command -v "$python" >/dev/null 2>&1 || continue
    exec "$python" - "$PORT" <<'PYEOF'
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PAGE = b"""<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenShell Lab cannot start</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:#0c0c0c; color:#e8e8e8; padding:24px;
         font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
  .card { max-width:660px; padding:40px 44px; background:#151515; border:1px solid #2a2a2a;
          border-radius:14px; }
  h1 { margin:0 0 8px; font-size:22px; color:#76b900; }
  p { margin:0 0 16px; color:#c6c6c6; font-size:15px; line-height:1.6; }
  code { background:#0c0c0c; border:1px solid #2a2a2a; border-radius:6px; padding:2px 7px;
         font-family:"JetBrains Mono",ui-monospace,Menlo,monospace; font-size:13px; color:#8fcb2b; }
  .note { color:#8f8f8f; font-size:13px; margin:0; }
</style></head>
<body><div class="card">
  <h1>The OpenShell Lab cannot start</h1>
  <p>The lab's page is served by a small Python server, which needs the packages
     <code>fastapi</code> and <code>uvicorn</code>. The Python in this container has neither.</p>
  <p>Both are part of the workshop's environment. Rebuild the project's container in NVIDIA AI
     Workbench (Environment, then Rebuild), wait for the build to finish, and open this tile
     again.</p>
  <p class="note">Nothing was changed, and nothing of the lab is running.</p>
</div></body></html>
"""


class Page(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(PAGE)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(PAGE)

    do_HEAD = do_POST = do_GET

    def log_message(self, *args):
        pass


ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), Page).serve_forever()
PYEOF
done

echo "start_lab.sh: no python3 on the PATH, so nothing can listen on port $PORT." >&2
exit 1
