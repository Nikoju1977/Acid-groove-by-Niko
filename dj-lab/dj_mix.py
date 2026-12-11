#!/usr/bin/env python3
"""Studio Niko / MrNikoju — DJ mix prototype. Requires FFmpeg/FFprobe.
Optional URL import requires yt-dlp and explicit permission for audio reuse.
Usage: python3 dj_mix.py tracks.json --output mix.mp3 --bpm 140 --bars 16
Manifest: [{"path":"track.wav","bpm":138,"cue":0,"bars":128},
           {"url":"https://...","authorized":true,"bpm":140,"cue":0,"bars":128}]
Cue is first downbeat in source seconds; bars count is in 4/4.
"""
import argparse, json, math, shutil, subprocess, sys, tempfile
from pathlib import Path
from urllib.parse import urlparse

def run(*args):
    subprocess.run([str(x) for x in args], check=True)

def duration(path):
    return float(subprocess.check_output(["ffprobe","-v","error","-show_entries",
        "format=duration","-of","default=nw=1:nk=1",str(path)], text=True).strip())

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("manifest",type=Path)
    p.add_argument("--output",type=Path,default=Path("MRNIKOJU-mix.mp3"))
    p.add_argument("--bpm",type=float,default=140)
    p.add_argument("--bars",type=int,default=16)
    a=p.parse_args()
    if not 80<=a.bpm<=200 or not 1<=a.bars<=64:
        p.error("Invalid BPM or transition bars")
    for tool in ("ffmpeg","ffprobe"):
        if not shutil.which(tool): p.error(tool+" not installed")
    tracks=json.loads(a.manifest.read_text(encoding="utf-8"))
    if not isinstance(tracks,list) or len(tracks)<2: p.error("At least two tracks required")
    if a.output.suffix.lower() not in (".mp3",".wav"): p.error("Output must be MP3 or WAV")
    if a.output.exists(): p.error("Output already exists")
    a.output.parent.mkdir(parents=True,exist_ok=True)
    beatbar=240/a.bpm
    overlap=a.bars*beatbar
    with tempfile.TemporaryDirectory(prefix="niko-dj-") as tmp:
        tmp=Path(tmp)
        segments=[]
        for i,t in enumerate(tracks):
            bpm=float(t["bpm"]); cue=float(t.get("cue",0)); bars=int(t["bars"])
            if not (math.isfinite(bpm) and 80<=bpm<=200 and math.isfinite(cue) and cue>=0 and bars>2*a.bars):
                p.error("Invalid track timing at index "+str(i))
            ratio=a.bpm/bpm
            if not .85<=ratio<=1.15: p.error("Tempo change exceeds 15%")
            if "path" in t:
                src=(a.manifest.parent/str(t["path"])).resolve()
                if not src.is_file(): p.error("Missing local file: "+str(src))
            elif "url" in t:
                if t.get("authorized") is not True: p.error("URL requires permission for download and remix")
                if urlparse(t["url"]).scheme!="https": p.error("Only HTTPS URLs accepted")
                if not shutil.which("yt-dlp"): p.error("Install yt-dlp first")
                src=tmp/("source-%03d.wav"%i)
                run("yt-dlp","--ignore-config","--no-playlist","--no-progress","-x","--audio-format","wav",
                    "-o",str(src.with_suffix(".%(ext)s")),"--",t["url"])
            else: p.error("Track requires path or authorized URL")
            seconds=bars*240/bpm
            if duration(src)+.02<cue+seconds: p.error("Track too short at index "+str(i))
            segment=tmp/("deck-%03d.wav"%i)
            run("ffmpeg","-v","error","-nostdin","-ss",cue,"-i",src,"-t",bars*beatbar,
                "-af","atrim=duration=%.9f,asetpts=PTS-STARTPTS,atempo=%.9f,volume=-3dB"%(seconds,ratio),
                "-ar","48000","-ac","2","-c:a","pcm_s24le",segment)
            if duration(segment)<bars*beatbar-.12: p.error("Unexpected short render")
            segments.append(segment)
        cmd=["ffmpeg","-v","error","-nostdin"]
        for segment in segments: cmd.extend(["-i",str(segment)])
        filters=[]
        prev="[0:a]"
        for i in range(1,len(segments)):
            dst="[x%d]"%i
            filters.append(prev+"[%d:a]acrossfade=d=%.9f:c1=qsin:c2=qsin"%(i,overlap)+dst)
            prev=dst
        filters.append(prev+"loudnorm=I=-12:TP=-1.5:LRA=8,aresample=48000[out]")
        cmd.extend(["-filter_complex",";".join(filters),"-map","[out]","-metadata","artist=MrNikoju"])
        cmd.extend(["-c:a","libmp3lame","-b:a","320k"] if a.output.suffix.lower()==".mp3" else ["-c:a","pcm_s24le"])
        partial=tmp/("mix"+a.output.suffix.lower())
        run(*cmd,partial)
        shutil.copyfile(partial,a.output)
    print("Rendered:",a.output,"duration:",round(duration(a.output),2),"seconds")
    print("Prototype: manually supplied BPM/downbeats; listen before distribution.")

if __name__=="__main__":
    main()
