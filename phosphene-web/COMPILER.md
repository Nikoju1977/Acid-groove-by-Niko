# NIKO — Local Emscripten compiler

Official Emscripten SDK 4.0.14, pinned to eff90ca04a3785f571a8095b3a42b63799cf384a. Source: https://github.com/emscripten-core/emsdk/tree/4.0.14. Free software; no cloud compute or automatic deployment. This installer does not invent a replacement compiler.

## One-time prerequisites
Linux/macOS or Windows WSL; Git, Bash, Node.js, Python 3, internet access for the initial SDK and source download, sufficient storage/RAM. All builds and audio generation are local. On mobile, build on a computer and use the browser output only after testing.

From the root of this branch:

```sh
bash phosphene-web/bootstrap-emsdk.sh --install
git submodule update --init --recursive vendor/phosphene
bash phosphene-web/bootstrap-emsdk.sh --build
```

The SDK setup pins the verified upstream revision and checks a real C++20 standard-library WASM program. --build then compiles the original Phosphene renderer, runs protocol unit tests, and runs an actual 10-second Full-On WASM render in Node. It checks WAV format, sample rate, duration and nonzero audio; the WAV is saved locally in generated/smoke-fullon.wav. A valid WAV is not proof of artistic quality. A failed stage stops the pipeline. --check only uses an existing SDK. The first compilation may initialize local SDK caches; no cloud runner is involved.

After a successful build, run `python3 -m http.server 8765` and open http://localhost:8765/phosphene-web/. Browser runtime and seven-minute render must still be tested. Do not deploy binaries until data-license and AGPL corresponding-source review is complete. SDK and generated artifacts are not committed.

Status at commit: scripts authored; complete SDK install and Phosphene compile/runtime not executed in the development container (no network access/SDK).
