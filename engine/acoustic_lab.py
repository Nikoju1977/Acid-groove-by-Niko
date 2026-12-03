"""SINGULARITY: offline loudness measurement, two-pass mastering, final-file acceptance.
No third-party Python packages; FFmpeg and ffprobe must be installed.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile

# House targets, not platform requirements; broadcast uses R128-style targets.
PROFILES = {
    "club": {"i": -12.0, "tp": -1.5, "lra": 9, "tolerance": 1.0, "ceiling": -1.0},
    "stream": {"i": -14.0, "tp": -1.5, "lra": 11, "tolerance": 1.0, "ceiling": -1.0},
    "dynamic": {"i": -18.0, "tp": -2.0, "lra": 15, "tolerance": 1.0, "ceiling": -1.5},
    "broadcast": {"i": -23.0, "tp": -1.5, "lra": 11, "tolerance": 0.5, "ceiling": -1.0},
}
def run(cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, timeout=900)

def profile_filter(p):
    return f'loudnorm=I={p["i"]}:TP={p["tp"]}:LRA={p["lra"]}'

def loudness(path, p, ffmpeg="ffmpeg"):
    r = run([ffmpeg, "-hide_banner", "-nostdin", "-v", "info", "-i", str(path),
             "-map", "0:a:0", "-af", profile_filter(p)+":print_format=json", "-f", "null", "-"])
    matches = re.findall(r'\{[^{}]*"input_i"[^{}]*\}', r.stderr, re.S)
    if not matches:
        raise ValueError("Missing FFmpeg loudness report")
    raw = json.loads(matches[-1])
    fields = {k:float(raw[k]) for k in ("input_i","input_tp","input_lra","input_thresh","target_offset")}
    if not all(math.isfinite(v) for v in fields.values()):
        raise ValueError("Invalid or silent audio: nonfinite loudness measurement")
    return fields

def probe(path, ffprobe="ffprobe"):
    r = run([ffprobe,"-v","error","-select_streams","a:0","-show_entries",
             "stream=codec_name,channels,sample_rate,bits_per_sample,duration:format=duration",
             "-of","json",str(path)])
    j = json.loads(r.stdout)
    s = j["streams"][0]
    duration=float(s.get("duration") or j["format"]["duration"])
    if not math.isfinite(duration) or duration<=0:
        raise ValueError("Invalid duration")
    return {"seconds":duration, "channels":int(s["channels"]), "rate":int(s["sample_rate"]),
            "bits":int(s.get("bits_per_sample") or 0), "codec":s["codec_name"]}

def analyze(path, profile="club", ffmpeg="ffmpeg", ffprobe="ffprobe"):
    p = PROFILES[profile]
    s = probe(path, ffprobe)
    m = loudness(path,p,ffmpeg)
    return {**s,"lufs_i":m["input_i"],"true_peak_dbtp":m["input_tp"],
            "lra_lu":m["input_lra"],"gate_lufs":m["input_thresh"]}

def acceptance(original, result, profile="club"):
    p=PROFILES[profile]
    reasons=[]
    if result["channels"]!=2 or result["rate"]!=48000 or result["bits"]!=24 or result["codec"]!="pcm_s24le":
        reasons.append("expected stereo PCM24 at 48 kHz")
    if abs(original["seconds"]-result["seconds"])>max(0.10, original["seconds"]*0.0005):
        reasons.append("duration drift")
    if abs(result["lufs_i"]-p["i"])>p["tolerance"]:
        reasons.append("integrated loudness outside profile tolerance")
    if result["true_peak_dbtp"]>p["ceiling"]:
        reasons.append("true peak exceeds ceiling")
    warnings=[]
    if original["lra_lu"]-result["lra_lu"]>3:
        warnings.append("LRA decreased by more than 3 LU; review dynamics by ear")
    return {"passed":not reasons,"reasons":reasons,"warnings":warnings}

def master(source,destination,profile="club",ffmpeg="ffmpeg",ffprobe="ffprobe"):
    source,destination=Path(source),Path(destination)
    if source.resolve()==destination.resolve() or destination.exists():
        raise ValueError("Output must be a new file; original is never overwritten")
    p=PROFILES[profile]
    source_meta=probe(source,ffprobe)
    m=loudness(source,p,ffmpeg)
    original={**source_meta,"lufs_i":m["input_i"],"true_peak_dbtp":m["input_tp"],"lra_lu":m["input_lra"]}
    filt=profile_filter(p)+f':measured_I={m["input_i"]}:measured_TP={m["input_tp"]}:measured_LRA={m["input_lra"]}:measured_thresh={m["input_thresh"]}:offset={m["target_offset"]}:linear=true:print_format=json'
    with tempfile.TemporaryDirectory(dir=destination.parent,prefix=".singularity-") as tmp:
        candidate=Path(tmp)/"candidate.wav"
        run([ffmpeg,"-hide_banner","-nostdin","-v","info","-i",str(source),"-map","0:a:0",
             "-af",filt,"-ar","48000","-ac","2","-c:a","pcm_s24le",str(candidate)])
        final=analyze(candidate,profile,ffmpeg,ffprobe)
        verdict=acceptance(original,final,profile)
        with source.open("rb") as f: source_hash=hashlib.file_digest(f,"sha256").hexdigest()
        with candidate.open("rb") as f: candidate_hash=hashlib.file_digest(f,"sha256").hexdigest()
        report={"schema":"niko-acoustic-v1","profile":profile,"targets":p,"original":original,
                "candidate":final,**verdict,"source_sha256":source_hash,"candidate_sha256":candidate_hash,
                "artistic_quality":"not_assessed","meter":"FFmpeg loudnorm; not independently certified"}
        if verdict["passed"]:
            # Hard link is atomic and refuses an existing output, including races.
            os.link(candidate,destination)
        return report

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",type=Path)
    parser.add_argument("--out",type=Path)
    parser.add_argument("--profile",choices=PROFILES,default="club")
    parser.add_argument("--ffmpeg",default="ffmpeg")
    parser.add_argument("--ffprobe",default="ffprobe")
    args=parser.parse_args()
    if args.out:
        report=master(args.source,args.out,args.profile,args.ffmpeg,args.ffprobe)
    else:
        report=analyze(args.source,args.profile,args.ffmpeg,args.ffprobe)
    print(json.dumps(report,indent=2,allow_nan=False))
    return 2 if report.get("passed") is False else 0
if __name__=="__main__":
    raise SystemExit(main())
