import importlib.util
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
import struct
import shutil
import json
import subprocess

spec = importlib.util.spec_from_file_location("bridge", Path(__file__).resolve().parents[1]/"engine/neural_bridge.py")
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

def make_wav(path, seconds=5, amp=1000):
    with wave.open(str(path),"wb") as w:
        w.setparams((2,2,44100,0,"NONE","not compressed"))
        w.writeframes(struct.pack("<hh",amp,-amp)*44100*seconds)

class BridgeTests(unittest.TestCase):
    def test_preview_source_is_real_bounded_excerpt(self):
        with tempfile.TemporaryDirectory() as d:
            original=Path(d)/"source.wav"
            preview=Path(d)/"preview.wav"
            make_wav(original,seconds=20)
            bridge.preview_source(original,preview)
            self.assertEqual(bridge.wav_info(preview)["seconds"],12)
            self.assertEqual(bridge.wav_info(original)["seconds"],20)
    def test_preview_ticket_bound_to_source_and_prompt_and_single_use(self):
        key=("hash", "Acidcore", 175, "prompt one")
        ticket=bridge.issue_approval(key)
        self.assertFalse(bridge.consume_approval(ticket,("hash","Acidcore",175,"other prompt")))
        ticket=bridge.issue_approval(key)
        self.assertTrue(bridge.consume_approval(ticket,key))
        self.assertFalse(bridge.consume_approval(ticket,key))
    def test_silence_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"silence.wav"
            make_wav(p,amp=0)
            with self.assertRaises(ValueError): bridge.wav_info(p)
    def test_duration_and_clipping_rejected(self):
        a={"seconds":420}
        for b in [{"seconds":400,"rms_db":-20,"peak_db":-2},{"seconds":420,"rms_db":-20,"peak_db":0},{"seconds":420,"rms_db":-60,"peak_db":-10}]:
            with self.assertRaises(ValueError): bridge.validate_pair(a,b)
    def test_pipeline_contract_with_stubbed_external_commands(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            source=folder/"source.wav"
            make_wav(source)
            args=SimpleNamespace(ace="ace-synth",models="/models",model="",ffmpeg="ffmpeg")
            calls=[]
            def run(cmd,**kwargs):
                calls.append(cmd)
                if cmd[0]=="ace-synth":
                    req=json.loads((folder/"request.json").read_text())
                    self.assertEqual(req["task_type"],"cover-nofsq")
                    self.assertEqual(req["lyrics"],"[Instrumental]")
                    self.assertEqual(req["output_format"],"wav24")
                    self.assertIn(str(source),cmd)
                    shutil.copy(source,folder/"request.wav")
                else:
                    shutil.copy(folder/"request.wav",folder/"final.wav")
            with patch.object(bridge.subprocess,"run",side_effect=run):
                final,a,b=bridge.process(source,folder,args,"Acidcore",175)
            self.assertEqual(len(calls),2)
            self.assertEqual(a,b)
            self.assertTrue(final.exists())
            self.assertTrue(source.exists())
    @unittest.skipUnless(shutil.which("ffmpeg"), "FFmpeg not installed")
    def test_real_ffmpeg_post_master_with_simulated_neural_input(self):
        with tempfile.TemporaryDirectory() as d:
            folder=Path(d)
            source=folder/"source.wav"
            ffmpeg=shutil.which("ffmpeg")
            subprocess.run([ffmpeg,"-v","error","-f","lavfi","-i","sine=frequency=110:duration=5","-ac","2","-c:a","pcm_s24le",str(source)],check=True)
            args=SimpleNamespace(ace="ace-synth",models="/models",model="",ffmpeg=ffmpeg)
            actual_run=subprocess.run
            def run(cmd,**kwargs):
                if cmd[0]=="ace-synth":
                    shutil.copy(source,folder/"request0.wav")
                else:
                    return actual_run(cmd,**kwargs)
            with patch.object(bridge.subprocess,"run",side_effect=run):
                final,a,b=bridge.process(source,folder,args,"Acidcore",175)
            self.assertEqual(b["bits"],24)
            self.assertEqual(b["rate"],48000)
            self.assertAlmostEqual(a["seconds"],b["seconds"],places=2)
            self.assertNotEqual(source.read_bytes(),final.read_bytes())
if __name__=="__main__":
    unittest.main()
