import json
import math
import random
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.lip_sync import build_lipsync, write_lipsync  # noqa: E402


def _pulse_train(rate=1000, seconds=1.6, lobes=(0.35, 0.80, 1.25), width=0.11):
    rng = random.Random(7)
    out = []
    for i in range(int(rate * seconds)):
        t = i / rate
        env = 0.0
        for c in lobes:
            env = max(env, math.exp(-((t - c) / width) ** 2))
        carrier = 0.6 * math.sin(2 * math.pi * 180 * t) + 0.25 * math.sin(2 * math.pi * 360 * t)
        out.append(int(9000 * env * carrier + rng.uniform(-40, 40)))
    return out


class LipSyncTests(unittest.TestCase):
    def test_dtw_puts_vowels_on_measured_energy_lobes(self):
        rate = 1000
        scene = {"duration_seconds": 1.6, "lines": [{"start_second": 0.0, "end_second": 1.6, "text": "x"}]}
        samples = _pulse_train(rate=rate)
        phones = [["s", "a", "t", "a", "k", "a"]]
        lip = build_lipsync(scene, [{"samples": samples, "rate": rate, "start": 0.0, "end": 1.6}], phones, fps=24)
        self.assertEqual(lip["mode"], "phoneme-dtw")
        self.assertEqual(len(lip["open"]), math.ceil(1.6 * 24))
        opens = lip["open"]
        for centre in (0.35, 0.80, 1.25):
            k = round(centre * 24)
            best = max(opens[max(0, k - 1):k + 2])
            self.assertGreater(best, 0.45, f"vowel at {centre}s should open the mouth (got {best})")
        for gap in (0.58, 1.02):
            k = round(gap * 24)
            self.assertLess(opens[k], 0.32, f"gap at {gap}s should stay nearly closed")
        self.assertLess(opens[-1], 0.05)

    def test_envelope_fallback_without_phonemes(self):
        rate = 1000
        scene = {"duration_seconds": 1.6, "lines": [{"start_second": 0.0, "end_second": 1.6, "text": "x"}]}
        samples = _pulse_train(rate=rate)
        lip = build_lipsync(scene, [{"samples": samples, "rate": rate, "start": 0.0, "end": 1.6}], None, fps=24)
        self.assertEqual(lip["mode"], "energy")
        self.assertGreater(max(lip["open"]), 0.4)
        self.assertEqual(len(lip["open"]), len(lip["wide"]))

    def test_payload_is_private_bounded_and_roundtrips(self):
        rate = 1000
        scene = {"duration_seconds": 1.0, "lines": [{"start_second": 0.1, "end_second": 0.9, "text": "rahasia"}]}
        samples = _pulse_train(rate=rate, seconds=0.8, lobes=(0.2, 0.5), width=0.08)
        lip = build_lipsync(scene, [{"samples": samples, "rate": rate, "start": 0.1, "end": 0.9}],
                            [["b", "a", "p", "a"]], fps=24)
        self.assertEqual(len(lip["open"]), 24)
        self.assertTrue(all(0.0 <= v <= 1.0 for v in lip["open"]))
        self.assertTrue(all(-1.0 <= v <= 1.0 for v in lip["wide"]))
        self.assertNotIn("rahasia", json.dumps(lip))
        self.assertLess(len(json.dumps(lip)), 4000)
        with tempfile.TemporaryDirectory() as tmp:
            out = write_lipsync(lip, Path(tmp) / "dialogue.lipsync.json")
            self.assertEqual(json.loads(out.read_text())["mode"], lip["mode"])

    def test_bundle_injects_lipsync_and_rejects_missing_token(self):
        with tempfile.TemporaryDirectory() as tmp:
            lip_path = Path(tmp) / "lip.json"
            lip_path.write_text(json.dumps({"fps": 24, "open": [0.1, 0.2], "wide": [0, 0]}))
            out = Path(tmp) / "scene.html"
            subprocess.run([sys.executable, str(ROOT / "tools/build_mobile_studio.py"),
                            "--scene", str(ROOT / "fixtures/contract-example.json"),
                            "--lip", str(lip_path), "--out", str(out)], check=True,
                           cwd=ROOT, stdout=subprocess.DEVNULL)
            html = out.read_text(encoding="utf-8")
            self.assertIn("window.STUDIO_LIPSYNC={\"fps\":24", html)
            self.assertNotIn("__LIPSYNC__", html)


if __name__ == "__main__":
    unittest.main()
