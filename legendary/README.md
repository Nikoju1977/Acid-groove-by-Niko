# NIKO Legendary Sound Engine
Standalone browser page and reusable original DSP module, independent from Gearmulator. Run from repository root with `python3 -m http.server 8765` and open /legendary/. Test: `node --test legendary/engine.test.mjs`. No dependencies, network requests or ROMs for original DSP. Mono PCM WAV 16-bit. Import the generated WAV manually in PAD 16. The main automatic generation pipeline is unchanged.

## Real hardware emulators — not yet embedded
Catalog of 14 products, six confirmed external WebAssembly ports. See https://ucor.net/licenses.html (Gearmulator 2.2.2 revision 8bb6b45151027df80c050ba19f6af1e37502987a; Emscripten 5.0.4). Source archive checksum SHA-256 bef905c648db1f669b77f7e839af5cef4d8e1cc691c2866daa619611a281402b. The μcor application as a whole is proprietary; only the listed Gearmulator modules and separately identified open-source components may be reused under their terms. Do not copy the full μcor app. Keep source, license and notices with any future distribution of GPL modules. No firmware is included. Only use firmware you are legally entitled to use. No ROM upload to GitHub or external server. No affiliation with manufacturers.

Next engineering gate: inspect exact GPL archive and wrapper API, compile pinned source, implement adapter and local ROM loading, test audio output against lawful firmware on each target platform. Until that is done the six modules are links only; all 14 original emulators are not embedded. No claim of hardware fidelity for original DSP.


## Native authentic plugin route (Windows/macOS/Linux)
Install the official Gearmulator plugin and supply your legitimately usable firmware following its own instructions. This repo does not supply either. Use only plugins from trusted sources; loading a native plugin executes local code. The optional CLI uses Spotify Pedalboard (GPL-3.0) installed separately, not bundled.
```sh
python -m pip install -r legendary/tools/requirements-native.txt
python legendary/tools/render_native.py --plugin "/path/to/Osirus.vst3" --bpm 128 --bars 4 --out virus.wav
```
Add repeatable `--effect "/path/to/Triplex.vst3"` arguments to chain effects in order, provided the particular plugin is supported by the host. A two-second tail is included. Import the stereo WAV into the sampler or DAW. Native plugin rendering is NOT browser execution; firmware/plugin compatibility remains untested. `--dry-run` tests MIDI timing without any plugin.
 
## Web source acquisition
The pinned official archive returned HTTP 403 to GitHub Actions on 2026-12-05. No successful download or compilation is claimed. If you obtain the official source archive through its normal download page, verify and inventory it locally:
```sh
python3 legendary/tools/audit-upstream.py /path/to/ucor-gearmulator-src-2026-10-07.tar.xz ./source-audit
```
No ROMs should be committed or uploaded. Do not execute archive build scripts before reviewing them.

## Browser to DAW
Export a standard type-0 MIDI file with tempo, 4/4 signature and exact measure length. Import it into an instrument track in Ableton or another MIDI-capable host, load your lawful Gearmulator plugin, render WAV and select it in Legendary or PAD 16. This is a manual exchange, not in-browser emulation. No ROM or WAV is uploaded. Test: `node --test legendary/midi.test.mjs`.
