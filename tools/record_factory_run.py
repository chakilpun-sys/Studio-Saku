#!/usr/bin/env python3
"""Add private GitHub Actions provenance to a render manifest without scene text."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def record(manifest_path: Path, scene_path: Path, engine_commit: str, run_id: str,
           run_attempt: int, retention_days: int = 1) -> dict:
    if len(engine_commit) != 40 or any(c not in "0123456789abcdef" for c in engine_commit.lower()):
        raise ValueError("engine_commit must be a full 40-character Git SHA")
    if not run_id.isdigit() or run_attempt < 1:
        raise ValueError("run_id and run_attempt must be positive numeric values")
    if retention_days != 1:
        raise ValueError("private render artifacts are intentionally limited to one day")
    manifest_path = manifest_path.resolve(strict=True)
    scene_path = scene_path.resolve(strict=True)
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    if data.get("format") != "studio-render-v0" or not isinstance(data.get("video"), dict):
        raise ValueError("not a studio-render-v0 manifest")
    data["pipeline"] = {
        "schema": "factory-run-v0",
        "source_repo": "chakilpun-sys/Studio-Saku-Gudang",
        "workflow": "Private scene factory",
        "run_id": run_id,
        "run_attempt": run_attempt,
        "engine_commit": engine_commit.lower(),
        "scene_sha256": sha256(scene_path),
        "artifact_retention_days": retention_days,
    }
    temporary = manifest_path.with_suffix(manifest_path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(manifest_path)
    return data


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--scene", type=Path, required=True)
    parser.add_argument("--engine-commit", required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--run-attempt", type=int, required=True)
    parser.add_argument("--retention-days", type=int, default=1)
    args = parser.parse_args()
    data = record(args.manifest, args.scene, args.engine_commit, args.run_id,
                  args.run_attempt, args.retention_days)
    print(json.dumps({"ok": True, "scene_sha256": data["pipeline"]["scene_sha256"],
                      "engine_commit": data["pipeline"]["engine_commit"],
                      "review_status": data["review"]["status"],
                      "publishing_enabled": data["publishing"]["enabled"]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
