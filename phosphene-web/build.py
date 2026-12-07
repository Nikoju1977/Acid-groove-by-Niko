#!/usr/bin/env python3
"""Build a local browser executable from the pinned upstream renderer (AGPL-3.0).
No cloud services, no dependencies downloaded by this script.
"""
from pathlib import Path
import re, shutil, subprocess, sys
ROOT = Path(__file__).resolve().parents[1]
UP = ROOT / "vendor/phosphene"
HERE = Path(__file__).resolve().parent
OUT = HERE / "generated"
PIN = "bb5de65c76c9efa8828b2b85ce0f1f71dfa4721e"
def run(*args, **kw):
    return subprocess.run(args, check=True, **kw)
def main():
    if not (UP / "Core/CMakeLists.txt").is_file():
        sys.exit("Run git submodule update --init --recursive vendor/phosphene first.")
    head = subprocess.check_output(["git", "-C", str(UP), "rev-parse", "HEAD"], text=True).strip()
    if head != PIN:
        sys.exit("Unexpected upstream revision: " + head)
    if not shutil.which("em++"):
        sys.exit("Activate a local Emscripten SDK (em++ missing).")
    core = UP / "Core"
    source_list = re.search(r"add_library\(PhospheneCore STATIC(.*?)\)", (core / "CMakeLists.txt").read_text(), re.S)
    if not source_list:
        sys.exit("Cannot identify the pinned core sources")
    sources = re.findall(r"src/[\w/]+\.cpp", source_list.group(1))
    if not sources or not all((core / s).is_file() for s in sources):
        sys.exit("Missing core source")
    OUT.mkdir(exist_ok=True)
    stage = OUT / "source"
    stage.mkdir(exist_ok=True)
    # CLI renders synchronously. In the single-thread browser target the background
    # Field loader must never start. Keep modified source alongside build artifacts.
    field = (core / "src/FieldLibrary.cpp").read_text()
    for signature in ("void retainFieldLoader()", "void releaseFieldLoader()"):
        needle = signature + "\n{"
        if field.count(needle) != 1:
            sys.exit("Unexpected Field loader implementation")
        field = field.replace(needle, needle + "\n#if defined(__EMSCRIPTEN__)\n    return; // browser CLI uses blocking field preload\n#endif")
    (stage / "FieldLibrary.cpp").write_text(field)
    cli = (UP / "Tools/render/main.cpp").read_text()
    # Avoid the platform executable discovery path in the virtual FS; use /.
    needle = "const std::string home = executableDirectory();"
    if cli.count(needle) != 1:
        sys.exit("Unexpected CLI resource lookup")
    cli = cli.replace(needle, 'const std::string home = "/";')
    serial = "probe::configureFromEnvironment();"
    if cli.count(serial) != 1:
        sys.exit("Unexpected CLI probe configuration")
    (stage / "main.cpp").write_text(cli.replace(serial, "probe::setThreads(1);"))
    assets = ["library.phoswt", "bass.phosmdl", "melody.phosmdl", "voices.phosvx"]
    for asset in assets:
        f = core / "data" / asset
        if not f.is_file() or f.stat().st_size < 1000:
            sys.exit("Missing engine data: " + asset)
    args = ["em++", "-std=c++20", "-O2", "-ffp-contract=off", "-fexceptions",
            '-DPHOS_VERSION="1.6.0"', '-DPHOS_SOURCE_DATA_DIR="/"',
            "-I" + str(core / "include"), "-I" + str(core / "third_party"),
            "-iquote", str(core / "src"), "-iquote", str(UP / "Tools/render")]
    args += [str(stage / "FieldLibrary.cpp") if s == "src/FieldLibrary.cpp" else str(core / s) for s in sources]
    args += [str(stage / "main.cpp"), "-sMODULARIZE=1", "-sEXPORT_ES6=1",
             "-sENVIRONMENT=worker,node", "-sALLOW_MEMORY_GROWTH=1", "-sSTACK_SIZE=16777216",
             "-sINITIAL_MEMORY=67108864", "-sMAXIMUM_MEMORY=1073741824",
             "-sINVOKE_RUN=0", "-sEXIT_RUNTIME=0", "-sFORCE_FILESYSTEM=1",
             "-sEXPORTED_RUNTIME_METHODS=['callMain','FS']", "-sDISABLE_EXCEPTION_CATCHING=0"]
    for asset in assets:
        args += ["--preload-file", str(core / "data" / asset) + "@/" + asset]
    args += ["-o", str(OUT / "phos-render.mjs")]
    run(*args)
    shutil.copyfile(UP / "LICENSE", OUT / "LICENSE-AGPL.txt")
    for credit in (core / "data").glob("CREDITS-*.md"):
        shutil.copyfile(credit, OUT / credit.name)
    print("Local build complete. Serve repository via python3 -m http.server 8765.")
if __name__ == "__main__":
    main()
