import hashlib
import http.client
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.parse import quote
import wave
import struct
from http.server import ThreadingHTTPServer
from engine import neural_bridge as bridge
from engine import ace15_adapter

def wav_bytes(seconds=12,amp=1500):
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/"track.wav"
        with wave.open(str(path),"wb") as w:
            w.setparams((2,2,44100,0,"NONE","not compressed"))
            w.writeframes(struct.pack("<hh",amp,-amp)*44100*seconds)
        return path.read_bytes()

class ChainTests(unittest.TestCase):
    def test_strict_sequential_http_contract(self):
        bridge.APPROVALS.clear()
        bridge.LINEAGE.clear()
        source=wav_bytes(20)
        calls=[]
        def processor(stage):
            def run(path,folder,args,caption,bpm):
                content=path.read_bytes()
                a=bridge.wav_info(path)
                calls.append((stage,caption,hashlib.sha256(content).hexdigest(),a["seconds"]))
                name = "held-preview.wav" if stage == 2 and a["seconds"] == 12 and caption.endswith("New second prompt") else "final.wav"
                final=folder/name
                final.write_bytes(wav_bytes(round(a["seconds"]),amp=1500+500*stage))
                return final,a,bridge.wav_info(final)
            return run
        rejected = threading.Event()
        finish_rejected_response = threading.Event()
        preview_sent = threading.Event()
        finish_preview_response = threading.Event()
        copyfileobj = bridge.shutil.copyfileobj
        def hold_preview_response(source_file, response):
            copyfileobj(source_file, response)
            if Path(source_file.name).name == "held-preview.wav":
                response.flush()
                preview_sent.set()
                finish_preview_response.wait(20)
        class HandlerWithSlowCleanup(bridge.Handler):
            def send_error(self, code, message=None, explain=None):
                super().send_error(code, message, explain)
                if message == "Listen to a fresh preview with these exact settings first" and self.headers.get("X-Niko-Prompt") == quote("Changed prompt"):
                    self.wfile.flush()
                    rejected.set()
                    finish_rejected_response.wait(20)
        server=ThreadingHTTPServer(("127.0.0.1",0), HandlerWithSlowCleanup)
        server.config=object()
        thread=threading.Thread(target=server.serve_forever,daemon=True)
        thread.start()
        def request(stage,path,body,prompt,ticket="",lineage=""):
            c=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=30)
            h={"Host":"127.0.0.1:8765","Origin":"http://127.0.0.1:8765","Content-Type":"audio/wav",
               "X-Niko-Local":"1","X-Niko-Stage":str(stage),"X-Niko-Prompt":quote(prompt),
               "X-Niko-Bpm":"175","X-Niko-Style":"Acidcore","X-Niko-Approval":ticket,"X-Niko-Lineage":lineage}
            try:
                c.request("POST","/api/neural/"+path,body,h)
                r=c.getresponse()
                return r.status,dict(r.getheaders()),r.read()
            finally:
                c.close()
        try:
            with (
                patch.object(bridge, "process_stage2", side_effect=processor(2)),
                patch.object(bridge, "process", side_effect=processor(3)),
                patch.object(bridge.shutil, "copyfileobj", side_effect=hold_preview_response),
            ):
                self.assertEqual(request(3,"preview",source,"Third prompt")[0],409)
                self.assertEqual(request(2,"process",source,"Second prompt")[0],409)
                self.assertEqual(calls,[])
                status,h,_=request(2,"preview",source,"Second prompt")
                self.assertEqual(status,200)
                ticket=h["X-Niko-Approval"]
                self.assertEqual(request(2,"process",source,"Changed prompt",ticket)[0],409)
                self.assertTrue(rejected.wait(3))
                try:
                    status,h,_=request(2,"preview",source,"New second prompt")
                    self.assertEqual(status,200)
                    self.assertTrue(preview_sent.wait(3))
                    status,h,second=request(2,"process",source,"New second prompt",h["X-Niko-Approval"])
                    self.assertEqual(status,200)
                    lineage=h["X-Niko-Lineage"]
                finally:
                    finish_preview_response.set()
                    finish_rejected_response.set()
                self.assertNotEqual(second,source)
                self.assertEqual(request(3,"preview",source,"Third prompt",lineage=lineage)[0],409)
                status,h,_=request(3,"preview",second,"Third prompt",lineage=lineage)
                self.assertEqual(status,200)
                ticket=h["X-Niko-Approval"]
                status,h,third=request(3,"process",second,"Third prompt",ticket,lineage)
                self.assertEqual(status,200)
                self.assertNotEqual(second,third)
                self.assertEqual(request(3,"process",second,"Third prompt",ticket,lineage)[0],409)
                self.assertEqual([x[0] for x in calls],[2,2,2,3,3])
                self.assertIn("New second prompt",calls[2][1])
                self.assertIn("Third prompt",calls[4][1])
                self.assertEqual(calls[4][2],hashlib.sha256(second).hexdigest())
                self.assertEqual([x[3] for x in calls],[12,12,20,12,20])
        finally:
            finish_preview_response.set()
            finish_rejected_response.set()
            server.shutdown()
            server.server_close()
            thread.join()
    def test_engine2_health_does_not_confuse_server_with_loaded_models(self):
        from io import BytesIO
        for models_initialized, expected in ((False, False), (True, True), (None, False)):
            with self.subTest(models_initialized=models_initialized):
                response = BytesIO(json.dumps({
                    "data": {"status": "ok", "models_initialized": models_initialized},
                    "code": 200, "error": None
                }).encode())
                response.status = 200
                with patch.object(ace15_adapter, "local_request", return_value=response):
                    self.assertIs(ace15_adapter.ready(), expected)

    def test_cpp_model_uses_exact_gguf_registry_filename(self):
        with tempfile.TemporaryDirectory() as d:
            filename = "acestep-v15-turbo-Q8_0.gguf"
            (Path(d) / filename).touch()
            self.assertEqual(bridge.resolve_cpp_model(filename, d), filename)
            self.assertEqual(bridge.resolve_cpp_model(filename[:-5], d), filename)
            self.assertEqual(bridge.resolve_cpp_model("", d), "")
            for name in ("other", "../" + filename):
                with self.assertRaises(ValueError):
                    bridge.resolve_cpp_model(name, d)

    def test_adapter_rejects_nonlocal_paths(self):
        for path in ["https://example.com/audio","//example.com/audio"]:
            with self.assertRaises(ValueError):
                ace15_adapter.local_request(path)
    def test_adapter_sends_prompt_and_source_to_documented_cover_api(self):
        from io import BytesIO
        source=wav_bytes()
        with tempfile.TemporaryDirectory() as d:
            src=Path(d)/"source.wav";src.write_bytes(source)
            dst=Path(d)/"result.wav"
            calls=[]
            def api(path,payload=None):
                calls.append((path,payload))
                if path=="/release_task":return {"data":{"task_id":"local-test"}}
                return {"data":[{"task_id":"local-test","status":1,"result":json.dumps([{"file":"/v1/audio?path=output.wav"}])}]}
            with patch.object(ace15_adapter,"api_json",side_effect=api),patch.object(ace15_adapter,"local_request",return_value=BytesIO(source)):
                ace15_adapter.cover(src,dst,"Organic afro groove",122,12)
            self.assertEqual(dst.read_bytes(),source)
            self.assertEqual(calls[0][1]["prompt"],"Organic afro groove")
            self.assertEqual(calls[0][1]["src_audio_path"],str(src.resolve()))
            self.assertEqual(calls[0][1]["task_type"],"cover")
if __name__=="__main__":
    unittest.main()
