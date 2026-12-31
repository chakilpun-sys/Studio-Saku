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
    for key in sorted(scene.keys() - required):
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
        if set(line) != {"speaker_id", "start_second", "end_second", "text", "mood"}:
            errors.append(f"lines[{index}] has missing or unknown fields")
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
    if character_ids and spoken_ids != set(character_ids):
        errors.append("both characters must speak at least once")
    return errors
