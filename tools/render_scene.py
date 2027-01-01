#!/usr/bin/env python3
"""Render a script-v0 scene to an MP4 offline using headless Chromium + FFmpeg.

The browser renders deterministic timestamps, not realtime MediaRecorder capture.
No network APIs, credentials, uploads, or posting are used. Audio is silent unless
an explicit local audio file is supplied.
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import math
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Sequence

ROOT = Path(__file__).resolve().parents[1]
WIDTH, HEIGHT = 720, 1280


def frame_count(duration_seconds: float, fps: int) -> int:
    if not isinstance(fps, int) or isinstance(fps, bool) or not 1 <= fps <= 30:
        raise ValueError("fps must be an integer from 1 to 30")
    if not isinstance(duration_seconds, (int, float)) or not math.isfinite(duration_seconds) or duration_seconds <= 0:
        raise ValueError("duration_seconds must be a positive finite number")
    return math.ceil(duration_seconds * fps)


def ffmpeg_command(
    frames_pattern: Path,
    output: Path,
    duration_seconds: float,
    fps: int,
    audio: Path | None = None,
) -> list[str]:
    count = frame_count(duration_seconds, fps)
    command = [
        "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
        "-framerate", str(fps), "-start_number", "0", "-i", str(frames_pattern),
    ]
    if audio is not None:
        command += ["-i", str(audio), "-map", "0:v:0", "-map", "1:a:0"]
    else:
        command += ["-map", "0:v:0", "-an"]
    command += [
        "-frames:v", str(count), "-t", f"{duration_seconds:.6f}",
        "-vf", f"scale={WIDTH}:{HEIGHT}:flags=lanczos",
        "-r", str(fps), "-c:v", "libx264", "-preset", "veryfast",
        "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
    ]
    if audio is not None:
        command += ["-af", "apad", "-c:a", "aac", "-b:a", "160k"]
    command.append(str(output))
    return command


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def render(scene_path: Path, output: Path, fps: int, audio: Path | None,
           announce: bool = True, audio_meta: dict[str, object] | None = None,
           lip_sync: Path | None = None) -> dict[str, object]:
    scene_path = scene_path.resolve(strict=True)
    output = output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    if audio is not None:
        audio = audio.resolve(strict=True)
        if not audio.is_file():
            raise ValueError("audio must be a local file")
    if lip_sync is not None:
        lip_sync = lip_sync.resolve(strict=True)
        if not lip_sync.is_file():
            raise ValueError("lip-sync timeline must be a local file")
    for executable in ("ffmpeg", "ffprobe"):
        if shutil.which(executable) is None:
            raise RuntimeError(f"{executable} is required")

    # Import lazily so the dependency-free unit tests work without a browser install.
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise RuntimeError("install requirements-render.txt before rendering") from exc

    with tempfile.TemporaryDirectory(prefix="studio-saku-render-") as temporary:
        work = Path(temporary)
        html = work / "scene.html"
        frames = work / "frames"
        frames.mkdir()
        subprocess.run(
            [sys.executable, str(ROOT / "tools/build_mobile_studio.py"),
             "--scene", str(scene_path), "--out", str(html)]
            + (["--lip", str(lip_sync)] if lip_sync is not None else []),
            check=True, cwd=ROOT, stdout=subprocess.DEVNULL,
        )
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                args=[
                    "--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle",
                    "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                    "--disable-dev-shm-usage", "--no-sandbox",
                ],
            )
            try:
                page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
                page.route("http://**/*", lambda route: route.abort())
                page.route("https://**/*", lambda route: route.abort())
                page.goto(html.as_uri(), wait_until="load", timeout=60_000)
                page.wait_for_function(
                    "window.__STUDIO_READY__ === true || window.__STUDIO_READY__ === false",
                    timeout=90_000,
                )
                ready = page.evaluate("window.__STUDIO_READY__")
                if not ready:
                    detail = page.evaluate("window.__STUDIO_ERROR__ || document.getElementById('status').textContent")
                    raise RuntimeError(f"scene runtime failed: {detail}")
                scene = page.evaluate("window.__studioTest.getScene()")
                duration = float(scene["duration_seconds"])
                count = frame_count(duration, fps)
                errors = page.evaluate("window.__studioTest.validate(window.__studioTest.getScene())")
                if errors:
                    raise ValueError("script-v0 rejected: " + "; ".join(errors))
                get_png = """() => {
                  const canvas = window.__studioTest.getCanvas();
                  const value = canvas.toDataURL('image/png');
                  return value.slice(value.indexOf(',') + 1);
                }"""
                for index in range(count):
                    timestamp = min(index / fps, duration)
                    page.evaluate("t => window.__studioTest.renderAt(t)", timestamp)
                    encoded = page.evaluate(get_png)
                    if not encoded:
                        raise RuntimeError(f"empty frame at index {index}")
                    (frames / f"{index:06d}.png").write_bytes(base64.b64decode(encoded, validate=True))
            finally:
                browser.close()

        subprocess.run(
            ffmpeg_command(frames / "%06d.png", output, duration, fps, audio),
            check=True, stdout=subprocess.DEVNULL,
        )

    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height",
         "-of", "json", str(output)],
        check=True, capture_output=True, text=True,
    )
    probed = json.loads(probe.stdout)
    manifest: dict[str, object] = {
        "format": "studio-render-v0",
        "scene_id": scene["scene_id"],
        "contract": "script-v0/0.1",
        "renderer": "headless Chromium + SwiftShader, timestamp-stepped",
        "video": {"path": output.name, "sha256": sha256(output), "bytes": output.stat().st_size,
                  "width": WIDTH, "height": HEIGHT, "fps": fps, "frames": count,
                  "duration_seconds": duration, "captions_burned_in": True},
        "audio": {"included": audio is not None, "source": audio.name if audio is not None else None,
                  "voice": audio_meta, "lip_sync": lip_sync is not None},
        "probe": probed,
        "review": {"status": "pending", "required": True},
        "publishing": {"enabled": False, "status": "not_configured"},
    }
    manifest_path = output.with_suffix(output.suffix + ".manifest.json")
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if announce:
        # Do not echo scene_id: private mode must keep story metadata out of public logs.
        print(json.dumps({"ok": True, "frames": count,
                          "duration_seconds": duration, "video_bytes": output.stat().st_size,
                          "audio_included": audio is not None, "manifest": manifest_path.name}, ensure_ascii=False))
    return manifest


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scene", type=Path, required=True, help="local script-v0 JSON")
    parser.add_argument("--out", type=Path, required=True, help="output MP4 path")
    parser.add_argument("--fps", type=int, default=24, help="output frame rate, 1-30 (default: 24)")
    parser.add_argument("--audio", type=Path, help="optional local dialogue/voiceover audio; absent means silent video")
    parser.add_argument("--lip-sync", type=Path, dest="lip_sync", help="optional per-frame mouth timeline JSON from tools/lip_sync.py")
    parser.add_argument("--redact-errors", action="store_true",
                        help="never print exception details; use when private scene data is in the workspace")
    args = parser.parse_args(argv)
    try:
        render(args.scene, args.out, args.fps, args.audio, lip_sync=args.lip_sync)
    except Exception as exc:
        if args.redact_errors:
            print(f"render failed: details redacted ({type(exc).__name__})", file=sys.stderr)
        else:
            print(f"render failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
