"""Small, dependency-free validator for the Studio Saku script-v0 contract."""
from __future__ import annotations

from typing import Any


def _is_number(value: Any) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def validate_scene(scene: Any) -> list[str]:
    errors: list[str] = []
    if not isinstance(scene, dict):
        return ["scene must be a JSON object"]

    required = {
        "contract_version", "scene_id", "episode", "duration_seconds",
        "setting", "characters", "blocking", "lines",
    }
    for key in sorted(required - scene.keys()):
        errors.append(f"missing required field: {key}")
    optional = {"dramatic_arc", "beats"}
    for key in sorted(scene.keys() - required - optional):
        errors.append(f"unknown field: {key}")

    if scene.get("contract_version") != "0.1":
        errors.append("contract_version must be 0.1")
    if not isinstance(scene.get("scene_id"), str) or not scene["scene_id"].strip():
        errors.append("scene_id must be a non-empty string")

    duration = scene.get("duration_seconds")
    if not _is_number(duration) or not 10 <= duration <= 15:
        errors.append("duration_seconds must be a number from 10 to 15")

    episode = scene.get("episode")
    if not isinstance(episode, dict):
        errors.append("episode must be an object")
    else:
        if set(episode) != {"season", "episode", "narrator_pov"}:
            errors.append("episode must contain only season, episode, narrator_pov")
        for key in ("season", "episode"):
            value = episode.get(key)
            if not isinstance(value, int) or isinstance(value, bool) or value < 1:
                errors.append(f"episode.{key} must be a positive integer")
        if isinstance(episode.get("episode"), int) and episode["episode"] > 30:
            errors.append("episode.episode must be at most 30")
        if episode.get("narrator_pov") not in {"girl", "boy"}:
            errors.append("episode.narrator_pov must be girl or boy")

    for key in ("setting", "blocking"):
        value = scene.get(key)
        if not isinstance(value, str) or not value.strip():
            errors.append(f"{key} must be a non-empty string")

    arc = scene.get("dramatic_arc")
    if arc is not None:
        arc_keys = {"desire", "tension", "turn", "after"}
        if not isinstance(arc, dict) or set(arc) != arc_keys or any(not isinstance(arc.get(k), str) or not arc[k].strip() for k in arc_keys):
            errors.append("dramatic_arc must contain non-empty desire, tension, turn, and after")

    characters = scene.get("characters")
    character_ids: list[str] = []
    if not isinstance(characters, list) or len(characters) != 2:
        errors.append("characters must contain exactly two entries")
        characters = characters if isinstance(characters, list) else []
    for index, character in enumerate(characters):
        if not isinstance(character, dict):
            errors.append(f"characters[{index}] must be an object")
            continue
        if set(character) != {"id", "name", "role", "voice_hint"}:
            errors.append(f"characters[{index}] has missing or unknown fields")
        for key in ("id", "name", "role"):
            value = character.get(key)
            if not isinstance(value, str) or not value.strip():
                errors.append(f"characters[{index}].{key} must be a non-empty string")
        if character.get("voice_hint") != "device-choice":
            errors.append(f"characters[{index}].voice_hint must be device-choice")
        if isinstance(character.get("id"), str) and character["id"].strip():
            character_ids.append(character["id"])
    if len(set(character_ids)) != len(character_ids):
        errors.append("character ids must be unique")

    lines = scene.get("lines")
    spoken_ids: set[str] = set()
    timed_lines: list[tuple[float, float, int]] = []
    if not isinstance(lines, list) or len(lines) < 2:
        errors.append("lines must contain at least two entries")
        lines = lines if isinstance(lines, list) else []
    for index, line in enumerate(lines):
        if not isinstance(line, dict):
            errors.append(f"lines[{index}] must be an object")
            continue
        required_line = {"speaker_id", "start_second", "end_second", "text", "mood"}
        optional_line = {"intent", "gaze_target", "gesture"}
        if not required_line <= set(line) or set(line) - required_line - optional_line:
            errors.append(f"lines[{index}] has missing or unknown fields")
        enum_fields = {
            "intent": {"ask_gently", "hide_feeling", "admit_care", "reassure", "invite", "accept", "deflect", "confess", "explain", "thank"},
            "gaze_target": {"partner", "prop", "down", "away"},
            "gesture": {"still", "look_down_at_prop", "small_smile", "small_nod", "hold_prop_close"},
        }
        for field, allowed in enum_fields.items():
            if field in line and line[field] not in allowed:
                errors.append(f"lines[{index}].{field} is not supported")
        speaker = line.get("speaker_id")
        if not isinstance(speaker, str) or speaker not in character_ids:
            errors.append(f"lines[{index}].speaker_id must reference a character")
        else:
            spoken_ids.add(speaker)
        start, end = line.get("start_second"), line.get("end_second")
        if not _is_number(start) or not _is_number(end):
            errors.append(f"lines[{index}] start_second and end_second must be numbers")
        else:
            if start < 0 or start >= end:
                errors.append(f"lines[{index}] must have 0 <= start_second < end_second")
            if _is_number(duration) and end > duration:
                errors.append(f"lines[{index}].end_second exceeds scene duration")
            timed_lines.append((float(start), float(end), index))
        text = line.get("text")
        if not isinstance(text, str) or not text.strip():
            errors.append(f"lines[{index}].text must be a non-empty string")
        if line.get("mood") not in {"neutral", "shy", "hopeful", "sad"}:
            errors.append(f"lines[{index}].mood is not supported")

    timed_lines.sort()
    for previous, current in zip(timed_lines, timed_lines[1:]):
        if current[0] < previous[1]:
            errors.append(f"lines[{current[2]}] overlaps the previous cue")

    beats = scene.get("beats", [])
    if not isinstance(beats, list):
        errors.append("beats must be an array")
        beats = []
    beat_intervals: list[tuple[float, float, int]] = []
    beat_kinds = {"opening", "reaction", "silence", "closing"}
    beat_actions = {"still", "shared_pause", "look_down_at_prop", "small_smile", "small_nod", "hold_prop_close"}
    gaze_targets = {"partner", "prop", "down", "away"}
    for index, beat in enumerate(beats):
        if not isinstance(beat, dict):
            errors.append(f"beats[{index}] must be an object")
            continue
        expected = {"start_second", "end_second", "kind", "focus_id", "action", "gaze_target"}
        if set(beat) != expected:
            errors.append(f"beats[{index}] has missing or unknown fields")
        start, end = beat.get("start_second"), beat.get("end_second")
        if not _is_number(start) or not _is_number(end) or start < 0 or start >= end or (_is_number(duration) and end > duration):
            errors.append(f"beats[{index}] has invalid time range")
        else:
            beat_intervals.append((float(start), float(end), index))
        if beat.get("kind") not in beat_kinds:
            errors.append(f"beats[{index}].kind is not supported")
        focus = beat.get("focus_id")
        if focus != "both" and focus not in character_ids:
            errors.append(f"beats[{index}].focus_id must be a character id or both")
        if beat.get("action") not in beat_actions:
            errors.append(f"beats[{index}].action is not supported")
        if beat.get("gaze_target") not in gaze_targets:
            errors.append(f"beats[{index}].gaze_target is not supported")
    all_intervals = sorted([(a,b,f"line {i}") for a,b,i in timed_lines] + [(a,b,f"beat {i}") for a,b,i in beat_intervals])
    for previous, current in zip(all_intervals, all_intervals[1:]):
        if current[0] < previous[1]:
            errors.append(f"{current[2]} overlaps {previous[2]}")
    if character_ids and spoken_ids != set(character_ids):
        errors.append("both characters must speak at least once")
    return errors
