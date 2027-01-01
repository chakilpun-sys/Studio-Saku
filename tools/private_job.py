#!/usr/bin/env python3
"""Load the private Gudang job descriptor and render it without leaking scene text.

This module is called only in the public workflow's explicitly gated private mode.
The caller has already checked out private-gudang with a repository-scoped token.
No secret, path, scene id, dialogue, or exception detail is printed here.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tools.record_factory_run import record  # noqa: E402
from tools.render_scene import render  # noqa: E402

JOB_KEYS = {"scene_path", "audio_path", "fps"}


def resolve_inside(root: Path, value: object) -> Path:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("private job path must be a non-empty string")
    candidate = Path(value)
    if candidate.is_absolute():
        raise ValueError("private job path must be relative")
    resolved_root = root.resolve(strict=True)
    resolved = (resolved_root / candidate).resolve(strict=True)
    if resolved_root not in resolved.parents:
        raise ValueError("private job path must stay inside the private repository")
    if not resolved.is_file():
        raise ValueError("private job path must be a regular file")
    return resolved


def load_job(gudang_root: Path) -> dict[str, object]:
    root = gudang_root.resolve(strict=True)
    job_path = resolve_inside(root, "factory/job.json")
    data = json.loads(job_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) != JOB_KEYS:
        raise ValueError("factory/job.json must contain exactly scene_path, audio_path, and fps")
    fps = data["fps"]
    if not isinstance(fps, int) or isinstance(fps, bool) or not 1 <= fps <= 30:
        raise ValueError("fps must be an integer from 1 to 30")
    scene = resolve_inside(root, data["scene_path"])
    audio = None if data["audio_path"] is None else resolve_inside(root, data["audio_path"])
    return {"scene_path": scene, "audio_path": audio, "fps": fps}


def render_private(
    gudang_root: Path,
    out_path: Path,
    engine_commit: str,
    run_id: str,
    run_attempt: int,
) -> dict:
    job = load_job(gudang_root)
    manifest = render(
        job["scene_path"], out_path, job["fps"], job["audio_path"], announce=False,
    )
    data = record(
        out_path.with_suffix(out_path.suffix + ".manifest.json"),
        job["scene_path"],
        engine_commit,
        run_id,
        run_attempt,
        retention_days=None,
        source_repo="chakilpun-sys/Studio-Saku",
        workflow="Scene factory",
        source_kind="private_gudang",
    )
    video = data["video"]
    return {
        "ok": True,
        "frames": video["frames"],
        "duration_seconds": video["duration_seconds"],
        "video_bytes": video["bytes"],
        "audio_included": data["audio"]["included"],
        "private_output_ready": True,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gudang-root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--engine-commit", required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--run-attempt", type=int, required=True)
    args = parser.parse_args()
    try:
        result = render_private(
            args.gudang_root, args.out, args.engine_commit, args.run_id, args.run_attempt,
        )
    except Exception as exc:
        print(f"private render failed: details redacted ({type(exc).__name__})", file=sys.stderr)
        return 1
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
