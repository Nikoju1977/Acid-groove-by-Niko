"""Build the three optional CC0 sample banks from pinned Git blobs.
Requires Python 3 and FFmpeg. Refuses altered, missing or silent audio.
"""
import base64
import hashlib
import json
from pathlib import Path
import struct
import subprocess
import tempfile
from urllib.parse import quote
from urllib.request import urlopen
import argparse

MANIFEST = Path(__file__).with_name("techno_multisamples.json")

def convert(raw, filename):
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp)/"source.wav"
        src.write_bytes(raw)
        pcm = subprocess.run(["ffmpeg","-v","error","-nostdin","-i",str(src),
            "-ac","1","-ar","24000","-t","1.2","-f","s16le","-acodec","pcm_s16le","pipe:1"],
            capture_output=True,check=True,timeout=30).stdout
    if not 2000 <= len(pcm) <= 57600 or len(pcm)%2:
        raise ValueError(f"Bad sample length: {filename}")
    samples = list(struct.unpack("<"+"h"*(len(pcm)//2),pcm))
    if max(map(abs,samples)) < 32:
        raise ValueError(f"Silent sample: {filename}")
    for i,x in enumerate(samples):
        samples[i]=round(x*min(1,i/48,(len(samples)-1-i)/480))
    return base64.b64encode(struct.pack("<"+"h"*len(samples),*samples)).decode("ascii")

def build(output):
    output.mkdir(parents=True,exist_ok=True)
    for bank in json.loads(MANIFEST.read_text()):
        roots=[]
        for note,path,expected in bank["roots"]:
            url="https://raw.githubusercontent.com/"+bank["repo"]+"/"+bank["ref"]+"/"+quote(path,safe="/")
            with urlopen(url,timeout=40) as response:
                raw=response.read(5_000_001)
            if len(raw)>5_000_000:
                raise ValueError("Source exceeds limit")
            actual=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\x00"+raw).hexdigest()
            if actual!=expected:
                raise ValueError("Git blob mismatch: "+path)
            roots.append([note,convert(raw,path)])
        dest=output/("instrument-"+bank["id"]+".js")
        dest.write_text("// CC0; see THIRD_PARTY_NOTICES.md\nglobalThis.NikoInstrumentPCM=globalThis.NikoInstrumentPCM||{};\nglobalThis.NikoInstrumentPCM["+json.dumps(bank["id"])+"]="+json.dumps(roots,separators=(",",":"))+";\n")
        print(dest, len(roots), "validated roots")

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--output",type=Path,default=Path("."))
    build(p.parse_args().output)
