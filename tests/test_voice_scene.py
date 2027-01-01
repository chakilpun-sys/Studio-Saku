import shutil
import sys
import tempfile
import unittest
import wave
from pathlib import Path

from tools.voice_scene import ROLE_PROFILES, VOICE_MODEL, _line_windows, build_dialogue


class VoiceSceneTests(unittest.TestCase):
    def test_lines_fit_inside_their_own_cue_windows(self):
        scene = {"duration_seconds": 12, "lines": [
            {"start_second": 0.5, "end_second": 3.25},
            {"start_second": 4.0, "end_second": 6.8},
            {"start_second": 7.35, "end_second": 9.7},
            {"start_second": 10.15, "end_second": 10.8},
        ]}
        windows = _line_windows(scene)
        self.assertEqual(windows[0], (0.5, 3.94))
        self.assertAlmostEqual(windows[-1][1], 11.94, places=2)
        for (start, end), line in zip(windows, scene["lines"]):
            self.assertGreaterEqual(start, line["start_second"])
            self.assertGreater(end, start)

    def test_two_roles_get_distinct_voice_profiles(self):
        self.assertLess(ROLE_PROFILES["siswa"]["pitch_ratio"], 0.9)
        self.assertGreater(ROLE_PROFILES["siswi"]["pitch_ratio"], 0.99)
        self.assertIn("CC BY-NC-SA", VOICE_MODEL["license"])

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("python3"), "needs ffmpeg")
    def test_build_dialogue_places_shaped_lines_on_timeline(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            fake = root / "fake-piper"
            fake.write_text(
                "#!/usr/bin/env python3\n"
                "import sys, wave, struct, math\n"
                "text = sys.stdin.read()\n"
                "length = 1.0 + 0.01 * len(text)\n"
                "out = sys.argv[sys.argv.index('-f') + 1]\n"
                "rate = 22050\n"
                "with wave.open(out, 'wb') as w:\n"
                "    w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)\n"
                "    frames = b''.join(struct.pack('<h', int(8000 * math.sin(2 * math.pi * 220 * i / rate))) for i in range(int(rate * length)))\n"
                "    w.writeframes(frames)\n"
            )
            fake.chmod(0o755)
            scene = root / "scene.json"
            scene.write_text(
                '{"duration_seconds": 12, "characters": [{"id": "a", "role": "siswi"}, {"id": "b", "role": "siswa"}],'
                ' "lines": [{"speaker_id": "a", "start_second": 0.5, "end_second": 3.0, "text": "satu dua tiga"},'
                ' {"speaker_id": "b", "start_second": 4.0, "end_second": 6.0, "text": "empat lima"}]}'
            )
            out = root / "dialogue.wav"
            meta = build_dialogue(
                scene, out, model=root / "model.onnx", config=root / "model.onnx.json",
                piper=str(fake), ffmpeg="ffmpeg", work_dir=root / "work",
            )
            with wave.open(str(out), "rb") as handle:
                self.assertEqual(handle.getframerate(), 44100)
                self.assertEqual(handle.getnchannels(), 1)
                self.assertAlmostEqual(handle.getnframes() / 44100.0, 12.0, places=2)
            self.assertEqual(meta["line_count"], 2)
            self.assertEqual(meta["voices"], 2)
            for line in meta["lines"]:
                self.assertLessEqual(line["speech_seconds"], line["window_seconds"] + 0.02)
            self.assertNotIn("satu dua", str(meta))


if __name__ == "__main__":
    unittest.main()
