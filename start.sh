#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
# SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
# 1-command start: serves the site on this computer.
# ./start.sh          serve it (stop with Ctrl+C)
# ./start.sh --check  load every page and feed once, check the links between pages, and stop
set -euo pipefail
cd "$(dirname "$0")"
command -v python3 >/dev/null || { echo "Install Python 3 first: https://www.python.org/downloads/" >&2; exit 1; }
if [ "${1:-}" = "--check" ]; then
  python3 - <<'PY'
import functools, http.server, pathlib, re, threading, urllib.parse, urllib.request, xml.etree.ElementTree
handler = functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=".")
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"
pages = sorted(str(p) for p in pathlib.Path(".").glob("changes/**/index.html"))
feeds = sorted(str(p) for p in pathlib.Path(".").glob("changes/*/feed.xml"))
links = set()
for page in ["index.html", *pages]:
    with urllib.request.urlopen(base + page) as answer:
        text = answer.read().decode()
    for link in re.findall(r'(?:href|src)="([^"#?]+)', text):
        address = urllib.parse.urljoin(base + page, link)
        if address.startswith(base):
            links.add(address)
for feed in feeds:
    with urllib.request.urlopen(base + feed) as answer:
        xml.etree.ElementTree.fromstring(answer.read())
for link in sorted(links):
    with urllib.request.urlopen(link) as answer:
        answer.read()
print(f"OK: {len(pages)} changelog pages, {len(feeds)} feeds and {len(links)} links between them answered")
PY
else
  echo "Open http://127.0.0.1:8000/changes/ (stop with Ctrl+C)"
  exec python3 -m http.server 8000 --bind 127.0.0.1
fi
