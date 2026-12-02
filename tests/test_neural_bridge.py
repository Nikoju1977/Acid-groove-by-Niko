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

spec = importlib.util.spec_from_file_location("bridge", Path(__file__).resolve().parents[1]/"engine/neural_bridge.py")
bridge = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bridge)

def make_wav(path, seconds=5, amp=1000):
    with wave.open(str(path),"wb") as w:
        w.setparams((2,2,44100,0,"NONE","not compressed"))
        w.writeframes(struct.pack("<hh",amp,-amp)*44100*seconds)

class BridgeTests(unittest.TestCase):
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
if __name__=="__main__":
    unittest.main()
