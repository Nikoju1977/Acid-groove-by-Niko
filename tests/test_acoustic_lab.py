import tempfile
import unittest
from pathlib import Path
import shutil
import subprocess
from engine import acoustic_lab as lab

class AcousticLabTests(unittest.TestCase):
    def test_profile_rejection(self):
        a={"seconds":420,"lra_lu":10}
        b={"seconds":420,"channels":2,"rate":48000,"bits":24,"codec":"pcm_s24le","lufs_i":-12,"true_peak_dbtp":-1.5,"lra_lu":9}
        self.assertTrue(lab.acceptance(a,b)["passed"])
        for override in ({"true_peak_dbtp":-0.1},{"lufs_i":-20},{"seconds":410},{"bits":16}):
            self.assertFalse(lab.acceptance(a,{**b,**override})["passed"])
        self.assertTrue(lab.acceptance(a,{**b,"lra_lu":2})["warnings"])
    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"),"FFmpeg required")
    def test_actual_two_pass_pcm24_and_non_destructive_export(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); source=root/"source.wav"; final=root/"master.wav"
            subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","sine=frequency=110:duration=12","-ac","2","-c:a","pcm_s16le",str(source)],check=True)
            original=source.read_bytes()
            report=lab.master(source,final)
            self.assertTrue(report["passed"],report)
            self.assertEqual(source.read_bytes(),original)
            self.assertTrue(final.exists())
            self.assertEqual(report["candidate"]["bits"],24)
            self.assertEqual(report["candidate"]["rate"],48000)
            self.assertAlmostEqual(report["candidate"]["lufs_i"],-12,delta=1)
            self.assertLessEqual(report["candidate"]["true_peak_dbtp"],-1)
            with self.assertRaises(ValueError): lab.master(source,final)
    @unittest.skipUnless(shutil.which("ffmpeg"),"FFmpeg required")
    def test_silence_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            source=Path(d)/"silence.wav"
            subprocess.run(["ffmpeg","-v","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo","-t","5",str(source)],check=True)
            with self.assertRaises(ValueError): lab.loudness(source,lab.PROFILES["club"])
if __name__=="__main__":
    unittest.main()
