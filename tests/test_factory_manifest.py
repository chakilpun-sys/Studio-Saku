import hashlib
import json
import tempfile
import unittest
from pathlib import Path

from tools.record_factory_run import record


class FactoryManifestTests(unittest.TestCase):
    def _manifest(self, root: Path) -> Path:
        manifest = root / "scene.mp4.manifest.json"
        manifest.write_text(json.dumps({
            "format": "studio-render-v0",
            "scene_id": "secret-id",
            "video": {"path": "scene.mp4"},
            "review": {"status": "pending", "required": True},
            "publishing": {"enabled": False, "status": "not_configured"},
        }))
        return manifest

    def test_public_fixture_records_provenance_without_copying_scene_text(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = self._manifest(root)
            scene = root / "scene.json"
            scene.write_text('{"dialogue":"fixture text not copied"}')
            data = record(manifest, scene, "c" * 40, "123456", 2,
                          retention_days=3, source_repo="chakilpun-sys/Studio-Saku",
                          workflow="Scene factory", source_kind="public_fixture")
            self.assertEqual(data["pipeline"]["engine_commit"], "c" * 40)
            self.assertEqual(data["pipeline"]["scene_sha256"],
                             hashlib.sha256(scene.read_bytes()).hexdigest())
            self.assertEqual(data["pipeline"]["source_kind"], "public_fixture")
            self.assertEqual(data["pipeline"]["artifact_retention_days"], 3)
            self.assertNotIn("fixture text not copied", manifest.read_text())
            self.assertEqual(data["review"]["status"], "pending")
            self.assertFalse(data["publishing"]["enabled"])

    def test_private_render_has_no_public_artifact_retention(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = self._manifest(root)
            scene = root / "scene.json"
            scene.write_text("{}")
            data = record(manifest, scene, "c" * 40, "123", 1, retention_days=None,
                          source_kind="private_gudang")
            self.assertIsNone(data["pipeline"]["artifact_retention_days"])
            self.assertEqual(data["pipeline"]["source_kind"], "private_gudang")

    def test_rejects_invalid_retention_and_source_kind(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            manifest = self._manifest(root)
            scene = root / "scene.json"
            scene.write_text("{}")
            for retention in (0, 2.5, True, 31):
                with self.subTest(retention=retention), self.assertRaises(ValueError):
                    record(manifest, scene, "c" * 40, "123", 1, retention_days=retention)
            with self.assertRaises(ValueError):
                record(manifest, scene, "c" * 40, "123", 1, source_kind="unknown")


if __name__ == "__main__":
    unittest.main()
