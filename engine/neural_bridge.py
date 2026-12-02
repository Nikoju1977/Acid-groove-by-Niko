"""Local sequential NIKO -> ACE-Step 1.5 -> ACE-Step.cpp bridge."""
import argparse
import hashlib
import secrets
import time
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import threading
import wave
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote
from engine import ace15_adapter

ROOT = Path(__file__).resolve().parents[1]
LIMIT = 180 * 1024 * 1024
LOCK = threading.Lock()
UPLOAD_SLOTS = threading.BoundedSemaphore(2)
APPROVALS = {}  # One-use local preview tickets; protected by LOCK.
LINEAGE = {}  # Stage-2 full output receipts, protected by LOCK.

def wav_info(path):
    with wave.open(str(path), "rb") as w:
        channels, rate, width, frames = w.getnchannels(), w.getframerate(), w.getsampwidth(), w.getnframes()
        if channels != 2 or rate not in (44100, 48000) or width not in (2, 3) or frames <= 0:
            raise ValueError("Invalid stereo PCM WAV")
        peak = 0
        total = count = 0
        scale = 1 << (8 * width - 1)
        while True:
            data = w.readframes(8192)
            if not data:
                break
            for i in range(0, len(data), width):
                s = int.from_bytes(data[i:i+width], "little", signed=True)
                peak = max(peak, abs(s))
                total += s*s
                count += 1
        if count != frames * channels or not peak:
            raise ValueError("Truncated or silent WAV")
        return {"seconds": frames/rate, "rate": rate, "bits": width*8,
                "peak_db": 20*math.log10(peak/scale),
                "rms_db": 10*math.log10(total/count/(scale*scale))}

def validate_pair(a, b):
    if abs(a["seconds"] - b["seconds"]) > max(0.25, a["seconds"] * 0.005):
        raise ValueError("Duration drift; original retained")
    if b["rms_db"] < -50 or b["peak_db"] > -0.5:
        raise ValueError("Silence or excessive final peak; original retained")

def preview_source(source, destination):
    with wave.open(str(source), "rb") as src:
        channels, width, rate, frames = src.getnchannels(), src.getsampwidth(), src.getframerate(), src.getnframes()
        if channels != 2 or rate not in (44100, 48000) or width not in (2, 3) or frames < 5*rate:
            raise ValueError("Invalid source WAV for preview")
        count = min(frames, 12*rate)
        start = min(frames-count, int(frames*0.15))
        src.setpos(start)
        data = src.readframes(count)
        if len(data) != count*channels*width:
            raise ValueError("Truncated source preview")
        with wave.open(str(destination), "wb") as dst:
            dst.setnchannels(channels)
            dst.setsampwidth(width)
            dst.setframerate(rate)
            dst.writeframes(data)
    return destination

def issue_approval(key):
    now = time.monotonic()
    for token, (expires, _) in list(APPROVALS.items()):
        if expires < now:
            APPROVALS.pop(token, None)
    while len(APPROVALS) >= 8:
        APPROVALS.pop(next(iter(APPROVALS)))
    token = secrets.token_urlsafe(24)
    APPROVALS[token] = (now+1800, key)
    return token

def consume_approval(token, key):
    record = APPROVALS.pop(token, None)
    return bool(record and record[0] >= time.monotonic() and record[1] == key)

def issue_lineage(path):
    now = time.monotonic()
    for token, (expires, _) in list(LINEAGE.items()):
        if expires < now:
            LINEAGE.pop(token, None)
    while len(LINEAGE) >= 8:
        LINEAGE.pop(next(iter(LINEAGE)))
    token=secrets.token_urlsafe(24)
    with path.open("rb") as f:
        LINEAGE[token]=(now+7200,hashlib.file_digest(f,"sha256").hexdigest())
    return token

def valid_lineage(token, digest):
    record=LINEAGE.get(token)
    return bool(record and record[0]>=time.monotonic() and record[1]==digest)

def normalize(source, destination, ffmpeg):
    subprocess.run([ffmpeg, "-nostdin", "-v", "error", "-y", "-i", str(source),
                    "-af", "loudnorm=I=-12:TP=-1.5:LRA=9", "-ar", "48000",
                    "-ac", "2", "-c:a", "pcm_s24le", str(destination)],
                   check=True, timeout=600)

def process_stage2(source, folder, args, caption, bpm):
    original=wav_info(source)
    raw=folder/"ace15.wav"
    ace15_adapter.cover(source,raw,caption,bpm,original["seconds"])
    final=folder/"final.wav"
    normalize(raw,final,args.ffmpeg)
    result=wav_info(final)
    validate_pair(original,result)
    return final, original, result

def resolve_cpp_model(name, folder):
    if not name:
        return ""
    if Path(name).name != name or "\\" in name:
        raise ValueError("ACE-Step.cpp model must be a filename")
    filename = name if name.endswith(".gguf") else f"{name}.gguf"
    if not (Path(folder) / filename).is_file():
        raise ValueError(f"ACE-Step.cpp model not found: {filename}")
    return filename

def process(source, folder, args, caption, bpm):
    original = wav_info(source)
    if not 5 <= original["seconds"] <= 605:
        raise ValueError("Only complete tracks from 5 to 605 seconds")
    req = folder / "request.json"
    req.write_text(json.dumps({
        "task_type": "cover-nofsq", "caption": caption,
        "lyrics": "[Instrumental]", "bpm": bpm, "timesignature": "4",
        "audio_cover_strength": 0.4,
        "synth_batch_size": 1, "output_format": "wav24",
        "seed": 42, "synth_model": resolve_cpp_model(args.model, args.models)
    }), encoding="utf-8")
    cmd = [args.ace, "--models", args.models, "--request", str(req),
           "--src-audio", str(source), "--ref-audio", str(source)]
    subprocess.run(cmd, cwd=folder, check=True, timeout=3600)
    candidates = sorted(folder.glob("request*.wav"))
    if len(candidates) != 1:
        raise ValueError("Expected exactly one ACE-Step WAV")
    final = folder / "final.wav"
    # Conservative final pass: loudness normalization and true-peak target.
    subprocess.run([args.ffmpeg, "-nostdin", "-v", "error", "-y", "-i", str(candidates[0]),
                    "-af", "loudnorm=I=-12:TP=-1.5:LRA=9", "-ar", "48000",
                    "-ac", "2", "-c:a", "pcm_s24le", str(final)],
                   check=True, timeout=600)
    result = wav_info(final)
    validate_pair(original, result)
    return final, original, result

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)
    def local(self):
        return self.headers.get("Host") in ("127.0.0.1:8765", "localhost:8765")
    def do_HEAD(self):
        if not self.local() or self.path.split('?', 1)[0] not in ('/', '/index.html', '/track-ui.js', '/track-worker.js', '/mobile-master-worker.js', '/sw.js', '/manifest.webmanifest', '/icon.svg'):
            return self.send_error(404)
        return super().do_HEAD()
    def do_GET(self):
        if not self.local():
            return self.send_error(403)
        if self.path == "/api/neural/health":
            engine2=ace15_adapter.ready()
            body=json.dumps({"ready":engine2,"engine2":engine2,"engine3":True}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type","application/json")
            self.send_header("Cache-Control","no-store")
            self.send_header("Content-Length",str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        # Serve only the application's static files, never repository metadata or local secrets.
        if self.path.split('?', 1)[0] not in ('/', '/index.html', '/track-ui.js', '/track-worker.js', '/mobile-master-worker.js', '/sw.js', '/manifest.webmanifest', '/icon.svg'):
            return self.send_error(404)
        return super().do_GET()
    def receive_source(self, source, length):
        # The slot belongs to the upload, not to the render or its response.
        if not UPLOAD_SLOTS.acquire(blocking=False):
            return None
        try:
            self.connection.settimeout(120)
            digest = hashlib.sha256()
            with source.open("wb") as out:
                while length:
                    chunk = self.rfile.read(min(length, 1024 * 1024))
                    if not chunk:
                        raise ValueError("Incomplete upload")
                    out.write(chunk)
                    digest.update(chunk)
                    length -= len(chunk)
            return digest.hexdigest()
        finally:
            UPLOAD_SLOTS.release()

    def do_POST(self):
        if self.path not in ("/api/neural/process", "/api/neural/preview"):
            return self.send_error(404)
        if not self.local() or self.headers.get("Origin") != "http://" + self.headers.get("Host","") or self.headers.get("X-Niko-Local") != "1":
            return self.send_error(403)
        try:
            n = int(self.headers.get("Content-Length","0"))
            bpm = int(self.headers.get("X-Niko-Bpm","145"))
            caption = self.headers.get("X-Niko-Style","Acid techno")[:160]
            stage = int(self.headers.get("X-Niko-Stage","0"))
            prompt = unquote(self.headers.get("X-Niko-Prompt",""))[:1600].strip()
            lineage = self.headers.get("X-Niko-Lineage","")
            if stage not in (2,3) or not prompt:
                raise ValueError("A valid stage and explicit prompt are required")
            if not 44 <= n <= LIMIT or not 90 <= bpm <= 300:
                raise ValueError("Invalid size or BPM")
            if self.headers.get("Content-Type") != "audio/wav":
                raise ValueError("WAV required")
        except ValueError as e:
            return self.send_error(400,str(e))
        try:
            with tempfile.TemporaryDirectory(prefix="niko-neural-") as tmp:
                folder = Path(tmp)
                source = folder / "source.wav"
                source_hash = self.receive_source(source, n)
                if source_hash is None:
                    return self.send_error(409, "Two local audio uploads already in progress")
                conflict = None
                if not LOCK.acquire(blocking=False):
                    return self.send_error(409, "Neural engine busy")
                try:
                    key = (stage,source_hash,caption,bpm,prompt,lineage)
                    audition = self.path == "/api/neural/preview"
                    if stage == 3 and not valid_lineage(lineage, source_hash):
                        conflict = "Stage 3 requires the exact full Stage 2 output"
                    elif not audition and not consume_approval(self.headers.get("X-Niko-Approval", ""), key):
                        conflict = "Listen to a fresh preview with these exact settings first"
                    else:
                        render_source = preview_source(source, folder / "preview-source.wav") if audition else source
                        processor = process_stage2 if stage == 2 else process
                        final, a, b = processor(render_source, folder, self.server.config,
                            caption + ", " + prompt, bpm)
                        if audition:
                            ticket = issue_approval(key)
                        elif stage == 2:
                            output_lineage = issue_lineage(final)
                finally:
                    LOCK.release()
                # A browser can start the next stage as soon as the last WAV
                # byte arrives, even if this handler is still cleaning up.
                if conflict:
                    return self.send_error(409, conflict)
                self.send_response(200)
                self.send_header("Content-Type","audio/wav")
                self.send_header("Content-Length",str(final.stat().st_size))
                self.send_header("Cache-Control","no-store")
                self.send_header("X-Niko-QC",json.dumps({"original":a,"candidate":b},separators=(",",":")))
                if audition:
                    self.send_header("X-Niko-Approval",ticket)
                elif stage==2:
                    self.send_header("X-Niko-Lineage",output_lineage)
                self.send_header("X-Niko-Stage",str(stage))
                self.end_headers()
                with final.open("rb") as f:
                    shutil.copyfileobj(f,self.wfile)
        except (BrokenPipeError, ConnectionResetError):
            pass
        except Exception as e:
            self.log_error("Neural processing failed: %s",e)
            self.send_error(422,"Neural processing failed; original retained")

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--ace",required=True,help="Path to ace-synth executable")
    p.add_argument("--models",required=True,help="Path to GGUF models directory")
    p.add_argument("--model",default="")
    p.add_argument("--ffmpeg",default="ffmpeg")
    args = p.parse_args()
    args.ace = str(Path(args.ace).resolve())
    args.models = str(Path(args.models).resolve())
    try:
        args.model = resolve_cpp_model(args.model, args.models)
    except ValueError as exc:
        p.error(str(exc))
    args.ffmpeg = shutil.which(args.ffmpeg)
    if not Path(args.ace).is_file() or not Path(args.models).is_dir() or not args.ffmpeg or not any(Path(args.models).glob("*.gguf")):
        p.error("Install ace-synth, GGUF models and FFmpeg first")
    server = ThreadingHTTPServer(("127.0.0.1",8765),Handler)
    server.config = args
    print("ACID GROOVE Triple Engine: http://127.0.0.1:8765 (ACE-Step 1.5 API on port 8001)")
    server.serve_forever()

if __name__ == "__main__":
    main()
