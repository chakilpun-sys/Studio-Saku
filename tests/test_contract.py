import copy
import json
import unittest
from pathlib import Path

from src.validate_scene import validate_scene


FIXTURE = Path(__file__).resolve().parents[1] / "fixtures" / "contract-example.json"


class ScriptContractTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.example = json.loads(FIXTURE.read_text(encoding="utf-8"))

    def test_example_is_valid(self):
        self.assertEqual(validate_scene(self.example), [])

    def test_scene_must_be_10_to_15_seconds(self):
        scene = copy.deepcopy(self.example)
        scene["duration_seconds"] = 9
        self.assertTrue(any("duration_seconds" in error for error in validate_scene(scene)))

    def test_both_characters_must_speak(self):
        scene = copy.deepcopy(self.example)
        scene["lines"][-1]["speaker_id"] = "missing-character"
        errors = validate_scene(scene)
        self.assertTrue(any("speaker_id" in error for error in errors))
        self.assertTrue(any("both characters" in error for error in errors))

    def test_cues_must_not_overlap(self):
        scene = copy.deepcopy(self.example)
        scene["lines"][1]["start_second"] = 2.0
        self.assertTrue(any("overlaps" in error for error in validate_scene(scene)))

    def test_unknown_fields_fail_closed(self):
        scene = copy.deepcopy(self.example)
        scene["posting_target"] = "some-platform"
        self.assertTrue(any("unknown field" in error for error in validate_scene(scene)))


if __name__ == "__main__":
    unittest.main()
