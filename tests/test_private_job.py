import json
import tempfile
import unittest
from pathlib import Path

from tools.private_job import load_job
from tools.publish_private_render import build_entries, target_paths


class PrivateJobTests(unittest.TestCase):
    def _repo(self, root: Path, job: dict) -> Path:
        repo = root / "gudang"
        (repo / "factory").mkdir(parents=True)
        (repo / "scene.json").write_text('{"dialogue":"private"}')
        (repo / "factory" / "job.json").write_text(json.dumps(job))
        return repo

    def test_loads_paths_only_inside_private_repository(self):
        with tempfile.TemporaryDirectory() as temp:
            repo = self._repo(Path(temp), {"scene_path": "scene.json", "audio_path": None, "fps": 24})
            job = load_job(repo)
            self.assertEqual(job["scene_path"], (repo / "scene.json").resolve())
            self.assertIsNone(job["audio_path"])
            self.assertEqual(job["fps"], 24)

    def test_rejects_parent_absolute_missing_and_symlink_escape(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            outside = root / "secret.json"
            outside.write_text("{}")
            repo = self._repo(root, {"scene_path": "scene.json", "audio_path": None, "fps": 24})
            (repo / "escape.json").symlink_to(outside)
            for scene_path in ("../secret.json", str(outside), "missing.json", "escape.json"):
                with self.subTest(scene_path=scene_path):
                    (repo / "factory" / "job.json").write_text(json.dumps(
                        {"scene_path": scene_path, "audio_path": None, "fps": 24}))
                    with self.assertRaises((ValueError, OSError)):
                        load_job(repo)

    def test_rejects_unknown_keys_or_invalid_fps(self):
        with tempfile.TemporaryDirectory() as temp:
            repo = self._repo(Path(temp), {"scene_path": "scene.json", "audio_path": None, "fps": 24, "print": True})
            with self.assertRaises(ValueError):
                load_job(repo)
            for fps in (0, 31, 24.0, True):
                (repo / "factory" / "job.json").write_text(json.dumps(
                    {"scene_path": "scene.json", "audio_path": None, "fps": fps}))
                with self.subTest(fps=fps), self.assertRaises(ValueError):
                    load_job(repo)


class PublisherTests(unittest.TestCase):
    def test_target_paths_are_deterministic_and_numeric(self):
        self.assertEqual(target_paths("987", 2), {
            "video": "renders/run-987-2/scene.mp4",
            "manifest": "renders/run-987-2/scene.mp4.manifest.json",
        })
        for run_id, attempt in (("../../x", 1), ("12", 0), ("abc", 1)):
            with self.subTest(run_id=run_id, attempt=attempt), self.assertRaises(ValueError):
                target_paths(run_id, attempt)

    def test_build_entries_reads_private_outputs_without_printing_content(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            video = root / "scene.mp4"
            manifest = root / "scene.mp4.manifest.json"
            video.write_bytes(b"fake-mp4")
            manifest.write_text('{"format":"studio-render-v0"}')
            entries = build_entries(video, manifest, "555", 1)
            self.assertEqual([e["path"] for e in entries], [
                "renders/run-555-1/scene.mp4",
                "renders/run-555-1/scene.mp4.manifest.json",
            ])
            manifest.write_text('{"format":"something-else"}')
            with self.assertRaises(ValueError):
                build_entries(video, manifest, "555", 1)


if __name__ == "__main__":
    unittest.main()
