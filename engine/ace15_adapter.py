"""Local ACE-Step 1.5 adapter. The API and bridge must share the source filesystem."""
import json
import time
from urllib.request import Request, build_opener, ProxyHandler, HTTPRedirectHandler
from urllib.parse import urlsplit
from pathlib import Path

BASE = "http://127.0.0.1:8001"
MAX_BYTES = 180 * 1024 * 1024

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

OPENER = build_opener(ProxyHandler({}), NoRedirect())

def local_request(path, payload=None, timeout=30):
    parsed = urlsplit(path)
    if not path.startswith("/") or path.startswith("//") or parsed.netloc or parsed.scheme:
        raise ValueError("ACE-Step endpoint must be local")
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = Request(BASE + path, data=data, headers={"Content-Type":"application/json"})
    return OPENER.open(request, timeout=timeout)

def api_json(path, payload=None):
    with local_request(path, payload, timeout=180) as response:
        obj = json.loads(response.read(2*1024*1024))
    if obj.get("code", 200) != 200 or obj.get("error"):
        raise ValueError("ACE-Step API error")
    return obj

def ready():
    try:
        with local_request("/health", timeout=3) as response:
            if response.status != 200:
                return False
            payload = json.loads(response.read(16 * 1024))
            state = payload.get("data") or {}
            return (payload.get("code") == 200 and not payload.get("error")
                    and state.get("status") == "ok" and state.get("models_initialized") is True)
    except Exception:
        return False

def cover(source, destination, prompt, bpm, seconds, seed=42):
    if not 10 <= seconds <= 601:
        raise ValueError("ACE-Step 1.5 cover duration out of range")
    response = api_json("/release_task", {
        "task_type":"cover", "src_audio_path":str(Path(source).resolve()),
        "prompt":prompt, "lyrics":"[Instrumental]", "bpm":bpm,
        "audio_duration":min(600,seconds), "time_signature":"4",
        "audio_cover_strength":0.4, "thinking":False, "use_format":False,
        "use_cot_caption":False, "use_cot_language":False,
        "use_random_seed":False, "seed":seed, "batch_size":1,
        "audio_format":"wav"
    })
    task_id = response.get("data",{}).get("task_id")
    if not isinstance(task_id,str) or not task_id:
        raise ValueError("Missing ACE-Step task id")
    deadline=time.monotonic()+3600
    while time.monotonic()<deadline:
        rows=api_json("/query_result", {"task_id_list":[task_id]}).get("data",[])
        row=next((x for x in rows if x.get("task_id")==task_id),None)
        if row and row.get("status")==2:
            raise ValueError("ACE-Step cover failed")
        if row and row.get("status")==1:
            results=row.get("result")
            if isinstance(results,str):
                results=json.loads(results)
            if not isinstance(results,list) or len(results)!=1:
                raise ValueError("Expected one ACE-Step output")
            path=results[0].get("file","")
            parts=urlsplit(path)
            if parts.scheme or parts.netloc:
                if parts.scheme!="http" or parts.hostname not in ("127.0.0.1","localhost") or parts.port!=8001:
                    raise ValueError("Nonlocal audio result rejected")
                path=parts.path+("?" + parts.query if parts.query else "")
            if urlsplit(path).path!="/v1/audio":
                raise ValueError("Unexpected audio result endpoint")
            with local_request(path,timeout=180) as response, Path(destination).open("wb") as out:
                total=0
                while True:
                    data=response.read(1024*1024)
                    if not data:
                        break
                    total+=len(data)
                    if total>MAX_BYTES:
                        raise ValueError("Audio result exceeds local limit")
                    out.write(data)
            if total<44:
                raise ValueError("Invalid ACE-Step result")
            return destination
        time.sleep(3)
    raise TimeoutError("ACE-Step generation timed out")
