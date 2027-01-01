import contextlib
import io
import tempfile
import unittest
from pathlib import Path

from tools.render_scene import ffmpeg_command, frame_count, main


class RenderSceneTests(unittest.TestCase):
    def test_frame_count_for_twelve_second_scene(self):
        self.assertEqual(frame_count(12, 24), 288)

    def test_frame_count_covers_fractional_last_frame(self):
        self.assertEqual(frame_count(10.01, 24), 241)

    def test_rejects_invalid_fps(self):
        for fps in (0, 31, 24.0, True):
            with self.subTest(fps=fps), self.assertRaises(ValueError):
                frame_count(12, fps)

    def test_silent_output_has_no_audio_stream(self):
        cmd = ffmpeg_command(Path("frames/%06d.png"), Path("out.mp4"), 12, 24)
        self.assertIn("-an", cmd)
        self.assertEqual(cmd[cmd.index("-frames:v") + 1], "288")
        self.assertIn("libx264", cmd)
        self.assertNotIn("-i", cmd[cmd.index("-i") + 2:])

    def test_audio_is_optional_and_padded_to_scene_length(self):
        cmd = ffmpeg_command(Path("frames/%06d.png"), Path("out.mp4"), 12, 24, Path("dialog.wav"))
        self.assertEqual(cmd.count("-i"), 2)
        self.assertIn("apad", cmd)
        self.assertIn("aac", cmd)
        self.assertNotIn("-an", cmd)

    def test_redacted_error_does_not_echo_private_path(self):
        with tempfile.TemporaryDirectory() as temp:
            missing = Path(temp) / "private-season-name.json"
            stderr = io.StringIO()
            with contextlib.redirect_stderr(stderr):
                code = main(["--scene", str(missing), "--out", str(Path(temp) / "out.mp4"),
                             "--redact-errors"])
            self.assertEqual(code, 1)
            self.assertIn("details redacted", stderr.getvalue())
            self.assertNotIn("private-season-name", stderr.getvalue())


if __name__ == "__main__":
    unittest.main()
