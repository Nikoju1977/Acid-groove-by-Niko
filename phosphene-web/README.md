# Phosphene Web — experimental local port
Original DSP by Rene Weller, AGPL-3.0. The independent browser tool in this folder is also licensed AGPL-3.0-or-later. See the upstream LICENSE in the pinned submodule. Modifications by Studio Niko Design (2026-12-07): WebAssembly build wrapper, single-thread Field loader bypass, CLI virtual resource path and browser interface. No original synth DSP replaced. No warranty.

## Local build, not a deployed product
1. Install and activate Emscripten locally (https://emscripten.org/docs/getting_started/downloads.html). No paid service required.
2. Run `git submodule update --init --recursive vendor/phosphene` from the repository root.
3. Run `python3 phosphene-web/build.py`.
4. Run `python3 -m http.server 8765` and open http://localhost:8765/phosphene-web/.
5. Run `node --test phosphene-web/protocol.test.mjs` for protocol checks.

The original CLI is executed in a dedicated Web Worker. It uses the original C++ instruments and composition, not JS imitations. Render quality is set to the upstream Quest profile for memory/CPU reasons. The 24-second preview and seven-minute render use matching settings, but duration can affect arrangement; they are not asserted bit-identical. The 24-bit WAV may consume significant RAM on mobile. No field recordings included beyond the four named bundled data packs; original field presets may be unavailable. No cloud workflow or automatic deployment.

This is uncompiled experimental code. Compiler, runtime, true audio output and long render remain unverified. If building fails, diagnose before release. Do not publish generated artifacts until data-pack licenses are individually verified, the corresponding source/build scripts/modified files are offered under AGPL, and combined-work license compatibility is reviewed. Keep the upstream data credits and license notices. No modification to the current Acid Groove public UI or main branch.
