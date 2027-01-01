#!/usr/bin/env python3
"""Autonomous factory planner: decides whether a render is needed and records state.

The factory is idempotent. A render only starts when the private job's inputs
(scene/audio/fps) or the public engine (style, runtime, renderer, voice tool)
actually changed, and failures are retried with a cooldown instead of every run.
State and the latest report live in the private Gudang repository; nothing
printed here contains dialogue, character names, scene ids or private paths.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tools.private_job import load_job  # noqa: E402
from tools.publish_private_render import GitHubAPI, build_entries, publish  # noqa: E402

STATE_PATH = "factory/state.json"
REPORT_PATH = "factory/reports/latest.json"
RETRY_COOLDOWN_MINUTES = 120
STATE_VERSION = 1

ENGINE_FILES = (
    "src/machine/director.js",
    "src/machine/scene-engine.js",
    "src/mobile-studio.template.html",
    "src/styles/mobile-studio.css",
    "src/styles/romance-toon-v1.js",
    "tools/build_mobile_studio.py",
    "tools/lip_sync.py",
    "tools/private_job.py",
    "tools/render_scene.py",
    "tools/voice_scene.py",
    "vendor/three.min.js",
)


def _sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _file_sha(path: Path) -> str:
    return _sha(path.read_bytes())


def utcnow() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_ts(value: object) -> datetime | None:
    if not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def engine_fingerprint(repo_root: Path) -> str:
    digest = hashlib.sha256()
    for rel in ENGINE_FILES:
        path = repo_root / rel
        if not path.is_file():
            raise ValueError(f"engine file missing: {rel}")
        digest.update(rel.encode("utf-8") + b"\0" + _file_sha(path).encode("ascii") + b"\n")
    return digest.hexdigest()


def input_fingerprint(gudang_root: Path, job: dict) -> str:
    digest = hashlib.sha256()
    digest.update(b"scene\0" + _file_sha(Path(job["scene_path"])).encode("ascii") + b"\n")
    audio = job["audio_path"]
    if audio is not None:
        digest.update(b"recorded\0" + _file_sha(Path(audio)).encode("ascii") + b"\n")
    else:
        digest.update(f"voice\0{job.get('voice', 'auto')}\n".encode("ascii"))
    digest.update(f"fps\0{job['fps']}\n".encode("ascii"))
    return digest.hexdigest()


def read_json(path: Path) -> dict | None:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return data if isinstance(data, dict) else None


def decide(repo_root: Path, gudang_root: Path, now: datetime | None = None) -> dict:
    now = now or datetime.now(timezone.utc)
    job = load_job(gudang_root)
    engine_fp = engine_fingerprint(repo_root)
    input_fp = input_fingerprint(gudang_root, job)
    state = read_json(gudang_root / STATE_PATH) or {}
    last_success = state.get("last_success") if isinstance(state.get("last_success"), dict) else None
    last_attempt = state.get("last_attempt") if isinstance(state.get("last_attempt"), dict) else None

    reason = None
    if not last_success:
        reason = "first_run"
    elif last_success.get("engine_fingerprint") != engine_fp:
        reason = "engine_changed"
    elif last_success.get("input_fingerprint") != input_fp:
        reason = "input_changed"
    else:
        render_rel = last_success.get("render_path")
        manifest_rel = last_success.get("manifest_path")
        if not isinstance(render_rel, str) or not (gudang_root / render_rel).is_file():
            reason = "render_missing"
        elif not isinstance(manifest_rel, str) or not (gudang_root / manifest_rel).is_file():
            reason = "render_missing"

    if reason is None:
        return {"need_render": False, "reason": "unchanged", "engine_fingerprint": engine_fp,
                "input_fingerprint": input_fp, "job": job}

    if last_attempt and last_attempt.get("status") == "failed" \
            and last_attempt.get("job_key") == _job_key(engine_fp, input_fp):
        attempted = parse_ts(last_attempt.get("at"))
        retry_after = parse_ts(last_attempt.get("retry_after"))
        if attempted is not None and retry_after is not None and now < retry_after:
            return {"need_render": False, "reason": "retry_backoff", "engine_fingerprint": engine_fp,
                    "input_fingerprint": input_fp, "job": job}
        if attempted is not None and retry_after is None and now < attempted + timedelta(minutes=RETRY_COOLDOWN_MINUTES):
            return {"need_render": False, "reason": "retry_backoff", "engine_fingerprint": engine_fp,
                    "input_fingerprint": input_fp, "job": job}
        return {"need_render": True, "reason": "retry_due", "engine_fingerprint": engine_fp,
                "input_fingerprint": input_fp, "job": job}
    return {"need_render": True, "reason": reason, "engine_fingerprint": engine_fp,
            "input_fingerprint": input_fp, "job": job}


def _job_key(engine_fp: str, input_fp: str) -> str:
    return _sha(f"{engine_fp}:{input_fp}".encode("ascii"))


def _write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


def _entry(path: str, data: dict) -> dict:
    return {"path": path, "bytes": (json.dumps(data, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode("utf-8")}


def _run_url(run_id: str, run_url: str | None = None) -> str:
    if run_url:
        return run_url
    return f"https://github.com/chakilpun-sys/Studio-Saku/actions/runs/{run_id}"


def finalize(args: argparse.Namespace) -> dict:
    now = utcnow()
    plan = decide(ROOT, args.gudang_root)
    job = plan["job"]
    engine_fp, input_fp = plan["engine_fingerprint"], plan["input_fingerprint"]
    job_key = _job_key(engine_fp, input_fp)
    manifest_path = args.manifest.resolve(strict=True)
    manifest = read_json(manifest_path) or {}
    video = manifest.get("video") if isinstance(manifest.get("video"), dict) else {}
    audio = manifest.get("audio") if isinstance(manifest.get("audio"), dict) else {}
    entries = build_entries(args.video, args.manifest, args.run_id, args.run_attempt)
    render_rel = entries[0]["path"]
    manifest_rel = entries[1]["path"]

    state = read_json(args.gudang_root / STATE_PATH) or {}
    record = {
        "job_key": job_key,
        "engine_fingerprint": engine_fp,
        "input_fingerprint": input_fp,
        "engine_commit": args.engine_commit,
        "run_id": args.run_id,
        "run_url": _run_url(args.run_id, args.run_url),
        "render_path": render_rel,
        "manifest_path": manifest_rel,
        "audio_included": bool(audio.get("included")),
        "voice_engine": (audio.get("voice") or {}).get("engine") if isinstance(audio.get("voice"), dict) else None,
        "duration_seconds": video.get("duration_seconds"),
        "frames": video.get("frames"),
        "at": now,
    }
    new_state = {"version": STATE_VERSION, "updated_at": now, "last_success": record, "last_attempt": None}
    report = {
        "version": STATE_VERSION,
        "status": "success",
        "run_id": args.run_id,
        "run_url": record["run_url"],
        "finished_at": now,
        "render_path": render_rel,
        "manifest_path": manifest_rel,
        "audio_included": record["audio_included"],
        "voice_engine": record["voice_engine"],
        "duration_seconds": record["duration_seconds"],
        "frames": record["frames"],
        "engine_commit": args.engine_commit,
        "message": "Render privat adegan selesai" + (" dengan suara." if record["audio_included"] else " (tanpa audio)."),
    }
    entries += [_entry(STATE_PATH, new_state), _entry(REPORT_PATH, report)]
    token = os.environ.get("GUDANG_TOKEN", "")
    result = publish(token, args.repo, args.branch, entries,
                     f"Render run {args.run_id}: private video, state and report")
    return {"ok": True, "run_id": args.run_id, "commit": result["commit"], "files": result["files"],
            "audio_included": record["audio_included"]}


def report_failure(args: argparse.Namespace) -> dict:
    now_dt = datetime.now(timezone.utc).replace(microsecond=0)
    now = now_dt.isoformat().replace("+00:00", "Z")
    retry_after = (now_dt + timedelta(minutes=RETRY_COOLDOWN_MINUTES)).isoformat().replace("+00:00", "Z")
    state = read_json(args.gudang_root / STATE_PATH) or {}
    job_key = None
    try:
        plan = decide(ROOT, args.gudang_root, now=now_dt)
        job_key = _job_key(plan["engine_fingerprint"], plan["input_fingerprint"])
    except Exception:
        job_key = None
    last_success = state.get("last_success") if isinstance(state.get("last_success"), dict) else None
    attempt = {"job_key": job_key, "status": "failed", "run_id": args.run_id, "at": now,
               "retry_after": retry_after, "stage": args.stage}
    new_state = {"version": STATE_VERSION, "updated_at": now, "last_success": last_success, "last_attempt": attempt}
    report = {
        "version": STATE_VERSION,
        "status": "failed",
        "run_id": args.run_id,
        "run_url": _run_url(args.run_id, args.run_url),
        "finished_at": now,
        "stage": args.stage,
        "retry_after": retry_after,
        "message": f"Render privat gagal di tahap {args.stage}. Retry otomatis setelah masa jeda.",
    }
    entries = [_entry(STATE_PATH, new_state), _entry(REPORT_PATH, report)]
    token = os.environ.get("GUDANG_TOKEN", "")
    result = publish(token, args.repo, args.branch, entries,
                     f"Report failed render run {args.run_id} ({args.stage})")
    return {"ok": True, "commit": result["commit"], "files": result["files"]}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    plan_p = sub.add_parser("plan")
    plan_p.add_argument("--gudang-root", type=Path, required=True)
    plan_p.add_argument("--github-output", type=Path)
    plan_p.add_argument("--json-out", type=Path)

    fin_p = sub.add_parser("finalize")
    fin_p.add_argument("--gudang-root", type=Path, required=True)
    fin_p.add_argument("--video", type=Path, required=True)
    fin_p.add_argument("--manifest", type=Path, required=True)
    fin_p.add_argument("--run-id", required=True)
    fin_p.add_argument("--run-attempt", type=int, required=True)
    fin_p.add_argument("--run-url")
    fin_p.add_argument("--engine-commit", required=True)
    fin_p.add_argument("--repo", default="chakilpun-sys/Studio-Saku-Gudang")
    fin_p.add_argument("--branch", default="main")

    fail_p = sub.add_parser("failure-report")
    fail_p.add_argument("--gudang-root", type=Path, required=True)
    fail_p.add_argument("--run-id", required=True)
    fail_p.add_argument("--run-attempt", type=int, required=True)
    fail_p.add_argument("--run-url")
    fail_p.add_argument("--stage", default="render")
    fail_p.add_argument("--repo", default="chakilpun-sys/Studio-Saku-Gudang")
    fail_p.add_argument("--branch", default="main")
    args = parser.parse_args()

    try:
        if args.command == "plan":
            result = decide(ROOT, args.gudang_root)
            public = {"need_render": result["need_render"], "reason": result["reason"]}
            if args.github_output:
                with args.github_output.open("a", encoding="utf-8") as handle:
                    handle.write(f"need_render={'true' if result['need_render'] else 'false'}\n")
                    handle.write(f"reason={result['reason']}\n")
            if args.json_out:
                args.json_out.parent.mkdir(parents=True, exist_ok=True)
                args.json_out.write_text(json.dumps(public), encoding="utf-8")
            print(json.dumps(public))
        elif args.command == "finalize":
            print(json.dumps(finalize(args)))
        else:
            print(json.dumps(report_failure(args)))
    except Exception as exc:
        print(f"factory automation failed: details redacted ({type(exc).__name__})", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
