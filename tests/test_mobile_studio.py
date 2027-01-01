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
        self.assertIn("RENDER_W=(softwareRaster||window.STUDIO_LOWRES)?540:720", html)
        self.assertIn("RENDER_H=(softwareRaster||window.STUDIO_LOWRES)?960:1280", html)
        self.assertNotRegex(html, r'<script\b[^>]*\bsrc\s*=')
        self.assertNotRegex(html, r'<link\b[^>]*\bhref\s*=')

    def test_visual_pass_keeps_composition_and_character_design_in_style_layer(self):
        engine = (ROOT / "src" / "machine" / "scene-engine.js").read_text(encoding="utf-8")
        style = (ROOT / "src" / "styles" / "romance-toon-v1.js").read_text(encoding="utf-8")
        self.assertIn("function cameraState(t)", engine)
        self.assertIn("boundary.from.position.clone().lerp(boundary.to.position,u)", engine)
        # Semireal Toon 1: adult 7-head lofted anatomy, sculpted eyes with curved eyelid caps,
        # layered strand hair, cloth and a real key/fill/rim + environment light rig.
        self.assertIn("root.RomanceToonV1={makeCharacter,updateCharacter,styleName:'Semireal Toon 1',envTexture}", style)
        self.assertIn("function loft(sections,opt)", style)
        self.assertIn("function strand(points,r0,r1,opt)", style)
        self.assertIn("upper cap swings down to blink", style)
        self.assertIn("if(T.ColorManagement)T.ColorManagement.legacyMode=false", engine)
        self.assertIn("RoomEnvironment", engine) if "RoomEnvironment" in engine else self.assertIn("PMREMGenerator", engine)
        self.assertIn("RomanceToonV1.envTexture()", engine)
        self.assertIn("ACESFilmicToneMapping", engine)
        self.assertNotIn("Knee socks", style)
        self.assertNotIn("head.position.set(0,1.89,0)", style)

    def test_caption_speaker_label_is_positioned_above_wrapped_caption(self):
        engine = (ROOT / "src" / "machine" / "scene-engine.js").read_text(encoding="utf-8")
        self.assertIn("const startY=base-(lines.length-1)*43;const nameY=Math.max(pad+140,startY-52)", engine)
        self.assertNotIn("fillText(name,W/2,H-250)", engine)

    def test_local_three_license_is_present(self):
        license_text = (ROOT / "vendor" / "THREE-LICENSE.txt").read_text(encoding="utf-8")
        self.assertIn("MIT License", license_text)
        self.assertTrue((ROOT / "vendor" / "three.min.js").stat().st_size > 500_000)

    def test_mouth_group_stays_on_face_surface_every_frame(self):
        """Regresi v1.3: posisi z grup mulut dulu ditimpa `round*.0032` tiap frame
        sehingga bibir tenggelam di dalam wajah dan mulut tak terlihat."""
        style = (ROOT / "src" / "styles" / "romance-toon-v1.js").read_text(encoding="utf-8")
        self.assertIn("mg.userData.baseZ=headSurfaceZ(cfg,0,cfg.mouthY)+.0050", style)
        self.assertIn("m.group.position.z=(m.group.userData.baseZ||0)+round*.0032", style)
        self.assertNotIn("m.group.position.z=round*.0032", style)


if __name__ == "__main__":
    unittest.main()
