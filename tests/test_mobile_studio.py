import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from src.validate_scene import validate_scene

ROOT = Path(__file__).resolve().parents[1]


class OfflineBundleTests(unittest.TestCase):
    def test_builds_standalone_offline_bundle_with_the_one_contract(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "scene-studio.html"
            subprocess.run(
                [sys.executable, str(ROOT / "tools" / "build_mobile_studio.py"), "--out", str(out)],
                check=True, capture_output=True, text=True,
            )
            html = out.read_text(encoding="utf-8")

        match = re.search(r'<script id="defaultScene" type="application/json">(.*?)</script>', html, re.S)
        self.assertIsNotNone(match)
        self.assertEqual(validate_scene(json.loads(match.group(1))), [])
        self.assertIn("default-src 'none'", html)
        self.assertIn("connect-src 'none'", html)
        self.assertIn("new T.WebGLRenderer", html)
        self.assertIn("root.StudioDirector={compile,ACTIONS}", html)
        self.assertIn("WebGL saat ini hanya viewport/pratinjau realtime", html)
        self.assertIn("captureStream(24)", html)
        self.assertIn("MediaRecorder", html)
        self.assertIn('id="audioFile" type="file" accept="audio/*"', html)
        self.assertIn("createMediaStreamDestination()", html)
        self.assertIn("audioTracks.forEach(t=>stream.addTrack(t))", html)
        self.assertIn("codecs=vp9,opus", html)
        self.assertIn("softwareRaster?360:540", html)
        self.assertIn("softwareRaster?640:960", html)
        self.assertNotRegex(html, r'<script\b[^>]*\bsrc\s*=')
        self.assertNotRegex(html, r'<link\b[^>]*\bhref\s*=')

    def test_visual_pass_keeps_composition_and_character_design_in_style_layer(self):
        engine = (ROOT / "src" / "machine" / "scene-engine.js").read_text(encoding="utf-8")
        style = (ROOT / "src" / "styles" / "romance-toon-v1.js").read_text(encoding="utf-8")
        self.assertIn("function cameraState(t)", engine)
        self.assertIn("boundary.from.position.clone().lerp(boundary.to.position,u)", engine)
        self.assertIn("Knee socks", style)
        self.assertIn("skin=mat(girl?'#c98563':'#ad7459',.82)", style)
        self.assertIn("const head=new T.Group(); head.position.set(0,1.89,0)", style)

    def test_caption_speaker_label_is_positioned_above_wrapped_caption(self):
        engine = (ROOT / "src" / "machine" / "scene-engine.js").read_text(encoding="utf-8")
        self.assertIn("const startY=base-(lines.length-1)*42;const nameY=Math.max(pad+90,startY-48)", engine)
        self.assertNotIn("fillText(name,W/2,H-250)", engine)

    def test_local_three_license_is_present(self):
        license_text = (ROOT / "vendor" / "THREE-LICENSE.txt").read_text(encoding="utf-8")
        self.assertIn("MIT License", license_text)
        self.assertTrue((ROOT / "vendor" / "three.min.js").stat().st_size > 500_000)


if __name__ == "__main__":
    unittest.main()
