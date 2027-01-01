#!/usr/bin/env python3
"""Synthesize free, offline Indonesian dialogue for a script-v0 scene (Piper TTS).

No cloud API, key, or paid service is used. The Piper voice model is downloaded
once by the workflow from Hugging Face (rhasspy/piper-voices, id_ID news_tts
medium, CC BY-NC-SA 4.0). Story text is only ever sent to the local TTS process
through stdin; nothing printed here contains dialogue, character names or paths.

Each line is placed on the scene timeline at its ``start_second`` and fitted
inside its cue window (never running into the next line). A speaker with the
"siswa" role gets a lower, longer vocal-tract profile so the two students sound
different while sharing one freely available voice model.
"""
from __future__ import annotations

import argparse
import array
import json
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

try:
    from tools.lip_sync import build_lipsync, write_lipsync
except ImportError:  # pragma: no cover - imported as a plain module by older callers
    from lip_sync import build_lipsync, write_lipsync

ROOT = Path(__file__).resolve().parents[1]
OUT_RATE = 44100

VOICE_MODEL = {
    "repo": "rhasspy/piper-voices",
    "path": "id/id_ID/news_tts/medium",
    "onnx": "id_ID-news_tts-medium.onnx",
    "config": "id_ID-news_tts-medium.onnx.json",
    "license": "CC BY-NC-SA 4.0 (dataset: s-sakti/data_indsp_news_tts)",
    "engine": "piper-tts (GPL-3.0)",
    "id": "piper-id_ID-news_tts-medium",
}

# role -> voice profile. pitch_ratio < 1 lowers pitch and formants (male-like),
# then tempo restores the original duration. All values stay deterministic.
ROLE_PROFILES = {
    "siswi": {"pitch_ratio": 1.03, "length_scale": 0.94, "gain": 1.0},
    "siswa": {"pitch_ratio": 0.80, "length_scale": 0.96, "gain": 0.96},
}
DEFAULT_PROFILE = {"pitch_ratio": 1.0, "length_scale": 0.95, "gain": 1.0}
MIN_LENGTH_SCALE = 0.62
EDGE_MARGIN = 0.06


def _wav_duration(path: Path) -> float:
    with wave.open(str(path), "rb") as handle:
        return handle.getnframes() / float(handle.getframerate())


def _run(cmd: list[str], text: str | None = None) -> None:
    subprocess.run(cmd, input=None if text is None else text.encode("utf-8"),
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def _synthesize_line(piper: str, model: Path, config: Path, text: str,
                     length_scale: float, out_wav: Path) -> None:
    _run([piper, "-m", str(model), "-c", str(config), "-f", str(out_wav),
          "--length-scale", f"{length_scale:.3f}"], text=text)


def _shape_voice(ffmpeg: str, src: Path, dst: Path, pitch_ratio: float) -> None:
    with wave.open(str(src), "rb") as handle:
        rate = handle.getframerate()
    filters = []
    if abs(pitch_ratio - 1.0) > 1e-3:
        new_rate = max(4000, int(round(rate * pitch_ratio)))
        filters.append(f"asetrate={new_rate}")
        filters.append(f"aresample={OUT_RATE}")
        filters.append(f"atempo={1.0 / pitch_ratio:.4f}")
    else:
        filters.append(f"aresample={OUT_RATE}")
    # A touch of air around the voice: gentle echo/reverb so lines do not sound like a
    # dry studio booth in an empty corridor (still 100% local ffmpeg, zero cost).
    filters.append("highpass=f=70")
    filters.append("aecho=0.9:0.55:32|64:0.14|0.06")
    _run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
          "-af", ",".join(filters), "-ac", "1", "-ar", str(OUT_RATE),
          "-c:a", "pcm_s16le", str(dst)])


def _read_pcm(path: Path) -> array.array:
    with wave.open(str(path), "rb") as handle:
        if handle.getframerate() != OUT_RATE or handle.getnchannels() != 1 or handle.getsampwidth() != 2:
            raise ValueError("unexpected shaped audio format")
        samples = array.array("h")
        samples.frombytes(handle.readframes(handle.getnframes()))
    return samples


def _line_windows(scene: dict) -> list[tuple[float, float]]:
    lines = scene["lines"]
    duration = float(scene["duration_seconds"])
    windows = []
    for index, line in enumerate(lines):
        start = float(line["start_second"])
        next_start = float(lines[index + 1]["start_second"]) if index + 1 < len(lines) else duration
        allowed_end = min(duration, next_start - EDGE_MARGIN)
        windows.append((start, max(start + 0.2, allowed_end)))
    return windows


def build_dialogue(scene_path: Path, out_wav: Path, *, model: Path, config: Path,
                   piper: str = "piper", ffmpeg: str = "ffmpeg",
                   work_dir: Path | None = None, fps: int = 24) -> dict:
    """Return generic stats only: never dialogue text, names or scene path."""
    scene = json.loads(scene_path.read_text(encoding="utf-8"))
    duration = float(scene["duration_seconds"])
    if not 0 < duration <= 60:
        raise ValueError("scene duration out of range")
    roles = {c["id"]: c.get("role", "") for c in scene["characters"]}
    lines = scene["lines"]
    windows = _line_windows(scene)
    total = int(round(duration * OUT_RATE))
    track = array.array("h", [0]) * total
    stats = []
    line_audio: list[dict] = []
    phonemes = phonemize_lines(scene, model, config)
    owned = work_dir is None
    temp = Path(tempfile.mkdtemp(prefix="studio-voice-")) if owned else work_dir
    temp.mkdir(parents=True, exist_ok=True)
    try:
        for index, line in enumerate(lines):
            text = str(line["text"]).strip()
            profile = ROLE_PROFILES.get(roles.get(line["speaker_id"], ""), DEFAULT_PROFILE)
            start, allowed_end = windows[index]
            available = allowed_end - start
            raw = temp / f"line-{index}-raw.wav"
            shaped = temp / f"line-{index}-shaped.wav"
            length_scale = profile["length_scale"]
            _synthesize_line(piper, model, config, text, length_scale, raw)
            shaped_duration = _raw_duration(raw, profile["pitch_ratio"])
            # Fit inside the cue window, capped so speech stays natural.
            if shaped_duration > available:
                length_scale = max(MIN_LENGTH_SCALE, length_scale * available / shaped_duration * 0.985)
                _synthesize_line(piper, model, config, text, length_scale, raw)
            _shape_voice(ffmpeg, raw, shaped, profile["pitch_ratio"])
            samples = _read_pcm(shaped)
            peak = max(1, max(abs(min(samples)), abs(max(samples)))) if samples else 1
            scale = min(1.0, (0.86 * 32767 / peak) * profile["gain"])
            offset = int(round(start * OUT_RATE))
            used = samples[:int(available * OUT_RATE)]
            line_audio.append({"start": start, "end": float(line["end_second"]),
                               "rate": OUT_RATE, "samples": used})
            limit = min(total, offset + min(len(samples), int(available * OUT_RATE)))
            for i in range(max(0, limit - offset)):
                value = track[offset + i] + int(samples[i] * scale)
                track[offset + i] = max(-32768, min(32767, value))
            stats.append({
                "role": roles.get(line["speaker_id"], "unknown"),
                "start": round(start, 3),
                "speech_seconds": round(len(samples) / OUT_RATE, 3),
                "window_seconds": round(available, 3),
                "length_scale": round(length_scale, 3),
                "pitch_ratio": round(profile["pitch_ratio"], 3),
            })
    finally:
        if owned:
            shutil.rmtree(temp, ignore_errors=True)

    # Faint deterministic room tone (corridor air) so silence between lines is not dead digital zero.
    seed = 20270102
    low = 0.0
    for i in range(total):
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        white = (seed / 0x3FFFFFFF) - 1.0
        low += (white - low) * 0.045
        value = track[i] + int(low * 480.0)
        track[i] = max(-32768, min(32767, value))

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as handle:
        handle.setnchannels(1)
        handle.setsampwidth(2)
        handle.setframerate(OUT_RATE)
        handle.writeframes(track.tobytes())

    lip_path = out_wav.with_suffix(".lipsync.json")
    lip = build_lipsync(scene, line_audio, phonemes, fps=fps)
    write_lipsync(lip, lip_path)
    return {
        "ok": True,
        "engine": VOICE_MODEL["id"],
        "license": VOICE_MODEL["license"],
        "voices": len({s["role"] for s in stats}),
        "line_count": len(stats),
        "audio_seconds": round(_wav_duration(out_wav), 3),
        "speech_seconds_total": round(sum(s["speech_seconds"] for s in stats), 3),
        "lip_sync": any(v > 0 for v in lip["open"]),
        "lip_sync_mode": lip["mode"],
        "lip_sync_frames": lip["frame_count"],
        "lines": stats,
    }


def phonemize_lines(scene: dict, model: Path, config: Path) -> list[list[str]] | None:
    """Ask the local Piper voice for the IPA phoneme tokens it will speak per line.

    Best effort: returns None when the Piper Python API or model files are not available
    (for example in the mocked unit test); lip-sync then falls back to envelope-only.
    Nothing returned here is ever printed or committed.
    """
    try:
        try:
            from piper_tts import PiperVoice
        except Exception:
            from piper import PiperVoice
        if not (Path(model).is_file() and Path(config).is_file()):
            return None
        voice = PiperVoice.load(str(model), config_path=str(config))
        result: list[list[str]] = []
        for line in scene.get("lines", []):
            text = str(line.get("text", "")).strip()
            sentences = voice.phonemize(text)
            tokens: list[str] = []
            for si, sentence in enumerate(sentences or []):
                if si:
                    tokens.append(" ")
                tokens.extend(sentence)
            result.append(tokens)
        return result
    except Exception:
        return None


def _raw_duration(raw: Path, pitch_ratio: float) -> float:
    """Piper writes 22.05 kHz mono; pitch-lowering stretches duration by 1/ratio."""
    if abs(pitch_ratio - 1.0) > 1e-3:
        return _wav_duration(raw) / pitch_ratio
    return _wav_duration(raw)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scene", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--model-dir", type=Path, required=True)
    parser.add_argument("--piper", default="piper")
    parser.add_argument("--ffmpeg", default="ffmpeg")
    args = parser.parse_args()
    try:
        result = build_dialogue(
            args.scene, args.out,
            model=args.model_dir / VOICE_MODEL["onnx"],
            config=args.model_dir / VOICE_MODEL["config"],
            piper=args.piper, ffmpeg=args.ffmpeg,
        )
    except Exception as exc:
        print(f"voice synthesis failed: details redacted ({type(exc).__name__})", file=sys.stderr)
        return 1
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
