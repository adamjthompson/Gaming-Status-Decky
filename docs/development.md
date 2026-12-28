# Development

Requirements: Node.js 18+, Python 3 with pip, and `zip`. pnpm 9 is fetched by `npx` as needed.

```
scripts/sync_agent.sh <agent tag>   # vendor gsa_linux.py, gsa_server.py, gsa_emulators.py, paho-mqtt, psutil, websockets
scripts/package.sh                  # build and zip into out/
```

`py_modules/` is committed so the release zip carries paho-mqtt, psutil, and websockets, since Decky doesn't install Python dependencies. `py_modules/AGENT_VERSION` records which Agent release the detection came from. The packages' exact versions and hashes are in `scripts/requirements-vendor.txt`: the sync refuses any other download, and leaves `py_modules/` unchanged if it fails. To try changes to an unreleased Agent, use `scripts/sync_agent.sh --local <path to Gaming Status Agent checkout>`.

| File | What it is |
|---|---|
| `main.py` | Decky backend: runs `gsa_linux` with Decky's folders, and exposes settings, status, and diagnostics to the panel |
| `src/index.tsx` | Quick Access Menu panel, and the listener that tells the backend which non-Steam shortcut is running |
| `py_modules/` | Vendored Agent detection and its dependencies |
