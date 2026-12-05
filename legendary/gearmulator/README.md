# Gearmulator offline bridge (GPL-3.0-only)
The supplied 2026-10-07 source archive has been inspected: SHA-256 matches upstream.json; 2,776 regular files; six JS loaders; no WASM or ROM. The C API clears its MIDI queue at entry to gmr_process, so this bridge passes raw MIDI bytes at exact block boundaries. It renders in a dedicated Worker, one machine at a time, 1–4 bars plus 2s tail, at the device-reported sample rate. The default firmware preset is used. It rejects silence, invalid ROM, nonfinite output and missing engines rather than substituting fake DSP.

## Local build
On Linux/macOS or WSL with Python 3.12+, git, make, CMake and network access to Emscripten:
```sh
python3 legendary/gearmulator/build-local.py "/path/to/ucor-gearmulator-src-2026-10-07.tar.xz"
python3 -m http.server 8765
```
Open http://localhost:8765/legendary/gearmulator/ . Build uses the upstream script and verifies all twelve generated file checksums. No paid API. The firmware remains local and is not included. Do not upload it. No build was executed in the current environment (Emscripten unavailable). The real engine and physical device playback require separate validation. The adapter's unit tests use a mock, not real DSP. WAV can be imported in PAD 16 manually; the automatic generator and live play are not yet wired to these engines. The upstream GPL source archive and notices are staged alongside the binaries for redistribution; review the combined-work licensing before publishing. The μcor proprietary application and skins are not bundled. No manufacturers' affiliation.
