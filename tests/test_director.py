import copy
import json
import shutil
import subprocess
import unittest
from pathlib import Path

from src.validate_scene import validate_scene

ROOT = Path(__file__).resolve().parents[1]


class DirectedScriptTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.example = json.loads((ROOT / "fixtures" / "contract-example.json").read_text(encoding="utf-8"))

    def test_dramatic_arc_and_beat_sheet_are_valid_in_the_single_contract(self):
        self.assertEqual(validate_scene(self.example), [])

    def test_story_beats_cannot_overlap_dialogue_or_exceed_scene(self):
        scene = copy.deepcopy(self.example)
        scene["beats"][1]["start_second"] = 3.4
        self.assertTrue(any("overlaps" in error for error in validate_scene(scene)))
        scene["beats"][1]["start_second"] = 11.8
        scene["beats"][1]["end_second"] = 12.2
        self.assertTrue(any("invalid time range" in error for error in validate_scene(scene)))

    def test_performance_is_semantic_not_a_style_or_posting_configuration(self):
        scene = copy.deepcopy(self.example)
        scene["lines"][0]["gesture"] = "skin_material_override"
        self.assertTrue(any("gesture" in error for error in validate_scene(scene)))
        scene = copy.deepcopy(self.example)
        scene["posting_target"] = "platform"
        self.assertTrue(any("unknown field" in error for error in validate_scene(scene)))

    @unittest.skipUnless(shutil.which("node"), "Node.js is needed for the pure director compiler test")
    def test_director_compiles_script_into_story_shots_and_actor_cues(self):
        subprocess.run(["node", str(ROOT / "tests" / "test_director.js")], cwd=ROOT, check=True, capture_output=True, text=True)


if __name__ == "__main__":
    unittest.main()
