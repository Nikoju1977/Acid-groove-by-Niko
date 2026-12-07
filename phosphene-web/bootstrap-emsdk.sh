#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION=4.0.14
PIN=eff90ca04a3785f571a8095b3a42b63799cf384a
SDK="${NIKO_EMSDK_DIR:-${HOME}/.cache/niko-emsdk/${VERSION}}"
MODE="${1:---check}"
case "$MODE" in --check|--install|--build) ;; *) echo "Usage: $0 [--check|--install|--build]" >&2; exit 2;; esac
for cmd in git python3 node; do command -v "$cmd" >/dev/null || { echo "Missing prerequisite: $cmd" >&2; exit 1; }; done
if [[ "$MODE" == --install ]]; then
  if [[ ! -d "$SDK/.git" ]]; then
    mkdir -p "$(dirname "$SDK")"
    git clone --depth 1 --branch "$VERSION" https://github.com/emscripten-core/emsdk.git "$SDK"
  fi
fi
if [[ ! -d "$SDK/.git" ]]; then echo "SDK missing: run $0 --install on a connected computer." >&2; exit 1; fi
if [[ "$(git -C "$SDK" rev-parse HEAD)" != "$PIN" ]]; then echo "Unexpected SDK revision" >&2; exit 1; fi
if [[ "$MODE" == --install ]]; then
  (cd "$SDK"; ./emsdk install "$VERSION"; ./emsdk activate "$VERSION")
fi
# The upstream SDK environment script references optional variables.
set +u
source "$SDK/emsdk_env.sh"
set -u
command -v em++ >/dev/null
actual="$(em++ --version)"
printf '%s\n' "$actual"
if [[ "$actual" != *"$VERSION"* ]]; then echo "Unexpected compiler version" >&2; exit 1; fi
TMP="$(mktemp -d)"
trap 'rm -rf -- "$TMP"' EXIT
cat > "$TMP/probe.cpp" <<'CPP'
#include <vector>
#include <cmath>
#include <cstdio>
int main() {
  std::vector<double> v{1.0, 4.0, 9.0};
  double result = std::sqrt(v[0]) + std::sqrt(v[1]) + std::sqrt(v[2]);
  if (result != 6.0) return 1;
  std::puts("EMSCRIPTEN C++20 WASM: PASS");
  return 0;
}
CPP
em++ -std=c++20 -O1 -sENVIRONMENT=node "$TMP/probe.cpp" -o "$TMP/probe.js"
node "$TMP/probe.js"
if [[ "$MODE" == --build ]]; then
  cd "$ROOT"
  python3 phosphene-web/build.py
  node --test phosphene-web/protocol.test.mjs
  node phosphene-web/smoke-render.mjs
fi
