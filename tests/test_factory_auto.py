import json
import shutil
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from tools.factory_auto import ENGINE_FILES, decide, input_fingerprint, engine_fingerprint, STATE_PATH

ROOT = Path(__file__).resolve().parents[1]


def _make_repo(root: Path) -> Path:
    repo = root / "engine"
    for rel in ENGINE_FILES:
        path = repo / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("x")
    (repo / "src/styles/romance-toon-v1.js").write_text("style-v1")
    return repo


def _make_gudang(root: Path, job: dict | None = None) -> Path:
    gudang = root / "gudang"
    (gudang / "factory").mkdir(parents=True)
    (gudang / "season-01").mkdir()
    (gudang / "season-01/scene.json").write_text('{"scene":"private"}')
    (gudang / "factory/job.json").write_text(json.dumps(job or {
        "scene_path": "season-01/scene.json", "audio_path": None, "fps": 24}))
    return gudang


def _success_state(repo: Path, gudang: Path) -> dict:
    from tools.private_job import load_job
    job = load_job(gudang)
    return {
        "version": 1,
        "last_success": {
            "engine_fingerprint": engine_fingerprint(repo),
            "input_fingerprint": input_fingerprint(gudang, job),
            "render_path": "renders/run-1-1/scene.mp4",
            "manifest_path": "renders/run-1-1/scene.mp4.manifest.json",
        },
        "last_attempt": None,
    }


class FactoryAutoTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.repo = _make_repo(self.root)
        self.gudang = _make_gudang(self.root)
        for rel in ("renders/run-1-1/scene.mp4", "renders/run-1-1/scene.mp4.manifest.json"):
            path = self.gudang / rel
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("x")

    def tearDown(self):
        self.temp.cleanup()

    def _write_state(self, state: dict = None):
        path = self.gudang / STATE_PATH
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(state if state is not None else _success_state(self.repo, self.gudang)))

    def test_first_run_needs_render(self):
        self.assertEqual(decide(self.repo, self.gudang)["reason"], "first_run")
        self.assertTrue(decide(self.repo, self.gudang)["need_render"])

    def test_unchanged_inputs_skip_render(self):
        self._write_state()
        result = decide(self.repo, self.gudang)
        self.assertFalse(result["need_render"])
        self.assertEqual(result["reason"], "unchanged")

    def test_engine_or_input_change_triggers_render(self):
        self._write_state()
        (self.repo / "src/styles/romance-toon-v1.js").write_text("style-v2")
        result = decide(self.repo, self.gudang)
        self.assertTrue(result["need_render"])
        self.assertEqual(result["reason"], "engine_changed")

    def test_scene_change_triggers_render(self):
        self._write_state()
        (self.gudang / "season-01/scene.json").write_text('{"scene":"edited"}')
        result = decide(self.repo, self.gudang)
        self.assertTrue(result["need_render"])
        self.assertEqual(result["reason"], "input_changed")

    def test_missing_private_render_triggers_render(self):
        self._write_state()
        (self.gudang / "renders/run-1-1/scene.mp4").unlink()
        self.assertEqual(decide(self.repo, self.gudang)["reason"], "render_missing")

    def test_failed_attempt_cools_down_then_retries(self):
        state = _success_state(self.repo, self.gudang)
        job = json.loads((self.gudang / "factory/job.json").read_text())
        from tools.private_job import load_job
        loaded = load_job(self.gudang)
        from tools.factory_auto import _job_key
        key = _job_key(engine_fingerprint(self.repo), input_fingerprint(self.gudang, loaded))
        now = datetime(2027, 1, 1, tzinfo=timezone.utc)
        (self.gudang / "season-01/scene.json").write_text('{"scene":"edited"}')
        loaded = load_job(self.gudang)
        key = _job_key(engine_fingerprint(self.repo), input_fingerprint(self.gudang, loaded))
        state["last_attempt"] = {"job_key": key, "status": "failed", "run_id": "9",
                                 "at": now.isoformat().replace("+00:00", "Z"),
                                 "retry_after": (now + timedelta(minutes=120)).isoformat().replace("+00:00", "Z")}
        self._write_state(state)
        cooled = decide(self.repo, self.gudang, now=now + timedelta(minutes=30))
        self.assertFalse(cooled["need_render"])
        self.assertEqual(cooled["reason"], "retry_backoff")
        due = decide(self.repo, self.gudang, now=now + timedelta(minutes=121))
        self.assertTrue(due["need_render"])
        self.assertEqual(due["reason"], "retry_due")

    def test_voice_mode_is_part_of_inputs_and_validated(self):
        job = json.loads((self.gudang / "factory/job.json").read_text())
        from tools.private_job import load_job
        before = input_fingerprint(self.gudang, load_job(self.gudang))
        job["voice"] = "none"
        (self.gudang / "factory/job.json").write_text(json.dumps(job))
        after = input_fingerprint(self.gudang, load_job(self.gudang))
        self.assertNotEqual(before, after)
        job["voice"] = "paid-cloud"
        (self.gudang / "factory/job.json").write_text(json.dumps(job))
        with self.assertRaises(ValueError):
            load_job(self.gudang)


if __name__ == "__main__":
    unittest.main()
