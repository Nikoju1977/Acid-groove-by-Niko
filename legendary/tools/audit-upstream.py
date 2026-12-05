"""Audit pinned upstream GPL archive; never execute its contents."""
import hashlib,json,pathlib,tarfile,sys
root=pathlib.Path(__file__).resolve().parents[1]
spec=json.loads((root/"upstream.json").read_text())
archive=pathlib.Path(sys.argv[1])
with archive.open("rb") as f:
    digest=hashlib.file_digest(f,"sha256").hexdigest()
if digest!=spec["sha256"]: raise SystemExit("Unexpected source checksum")
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
report=[]
with tarfile.open(archive,"r:xz") as t:
    for m in t:
        p=pathlib.PurePosixPath(m.name)
        if p.is_absolute() or ".." in p.parts: raise SystemExit("Unsafe archive path")
        if not m.isfile(): continue
        name=p.name.lower()
        # Inventory candidate build interfaces, licenses and wrapper source files.
        if name.startswith(("readme","license","copying","third-party","build")) or name=="cmakelists.txt" or (p.suffix in (".js",".mjs",".cpp",".h") and any(k in str(p).lower() for k in ("wasm","webassembly","worklet","wrapper","emscripten"))):
            report.append({"path":m.name,"bytes":m.size})
            if len(report)>100000: raise SystemExit("Excessive inventory")
            if m.size<200000 and (name.startswith(("readme","build","third-party")) or "worklet" in name or "wrapper" in name):
                f=t.extractfile(m)
                if f is not None:
                    (out/(hashlib.sha256(m.name.encode()).hexdigest()[:16]+"-"+p.name+".txt")).write_bytes(f.read())
(out/"inventory.json").write_text(json.dumps(report,indent=2))
if not report: raise SystemExit("No build/license candidates")
print("SHA256 verified; candidates:",len(report))
for m in report[:100]: print(json.dumps(m))
