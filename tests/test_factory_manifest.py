import json
import tempfile
import unittest
from pathlib import Path

from tools.record_factory_run import record


class FactoryManifestTests(unittest.TestCase):
    def test_records_provenance_without_copying_scene_text(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = root / "video.mp4.manifest.json"
            manifest.write_text(json.dumps({"format": "studio-render-v0", "scene_id": "secret-id",
                                            "video": {"path": "video.mp4"},
                                            "review": {"status": "pending", "required": True},
                                            "publishing": {"enabled": False, "status": "not_configured"}}))
            scene = root / "scene.json"
            scene.write_text('{"dialogue":"private text not copied"}')
            data = record(manifest, scene, "c" * 40, "123456", 2)
            self.assertEqual(data["pipeline"]["engine_commit"], "c" * 40)
            self.assertEqual(data["pipeline"]["scene_sha256"], __import__("hashlib").sha256(scene.read_bytes()).hexdigest())
            self.assertNotIn("private text not copied", manifest.read_text())
            self.assertEqual(data["review"]["status"], "pending")
            self.assertFalse(data["publishing"]["enabled"])

    def test_rejects_non_one_day_retention(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = root / "manifest.json"
            manifest.write_text('{"format":"studio-render-v0","video":{}}')
            scene = root / "scene.json"
            scene.write_text('{}')
            with self.assertRaises(ValueError):
                record(manifest, scene, "c" * 40, "123", 1, retention_days=2)


if __name__ == "__main__":
    unittest.main()
