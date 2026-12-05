#!/usr/bin/env python3
"""Stage exact locally supplied GPL sources and build with the upstream recipe."""
import hashlib, pathlib, shutil, subprocess, sys, tarfile, tempfile
ROOT=pathlib.Path(__file__).resolve().parent
EXPECTED="bef905c648db1f669b77f7e839af5cef4d8e1cc691c2866daa619611a281402b"
def digest(p):
    with p.open("rb") as f: return hashlib.file_digest(f,"sha256").hexdigest()
def main():
    if len(sys.argv)!=2: raise SystemExit("Usage: python3 build-local.py ARCHIVE.tar.xz")
    archive=pathlib.Path(sys.argv[1]).resolve()
    if digest(archive)!=EXPECTED: raise SystemExit("Archive non conforme")
    with tempfile.TemporaryDirectory(prefix="niko-gmr-") as tmp:
        with tarfile.open(archive,"r:xz") as t:
            members=t.getmembers()
            if any(not (m.isfile() or m.isdir()) for m in members): raise SystemExit("Entrée TAR non autorisée")
            t.extractall(tmp,filter="data")
        src=pathlib.Path(tmp)/"ucor-gearmulator-src-2026-10-07"
        subprocess.run(["bash","build.sh"],cwd=src,check=True)
        names=[line.split() for line in (src/"SHA256SUMS-engines.txt").read_text().splitlines() if line.strip()]
        if len(names)!=12: raise SystemExit("Manifest incomplet")
        stage=pathlib.Path(tmp)/"engines"
        stage.mkdir()
        for sha,name in names:
            if pathlib.Path(name).name!=name or digest(src/"out"/name)!=sha: raise SystemExit("Binaire non conforme")
            shutil.copy2(src/"out"/name,stage/name)
        for name in ("COPYING","THIRD-PARTY-NOTICES.txt","SHA256SUMS-engines.txt"):
            shutil.copy2(src/name,stage/name)
        # Exact corresponding source for any redistributed build, not firmware.
        shutil.copy2(archive,stage/"ucor-gearmulator-src-2026-10-07.tar.xz")
        dest=ROOT/"engines"
        if dest.exists(): raise SystemExit("Déplacer engines existant avant remplacement")
        shutil.copytree(stage,dest)
        print("12 fichiers validés. Démarrer le serveur HTTP local et ouvrir /legendary/gearmulator/.")
if __name__=="__main__": main()
