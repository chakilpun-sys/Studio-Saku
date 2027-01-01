#!/usr/bin/env python3
"""Add GitHub Actions provenance to a render manifest without copying scene text."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

SOURCE_KINDS = {"public_fixture", "private_gudang"}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def record(
    manifest_path: Path,
    scene_path: Path,
    engine_commit: str,
    run_id: str,
    run_attempt: int,
    retention_days: int | None = 3,
    source_repo: str = "chakilpun-sys/Studio-Saku",
    workflow: str = "Scene factory",
    source_kind: str = "public_fixture",
) -> dict:
    if len(engine_commit) != 40 or any(c not in "0123456789abcdef" for c in engine_commit.lower()):
        raise ValueError("engine_commit must be a full 40-character Git SHA")
    if not run_id.isdigit() or run_attempt < 1:
        raise ValueError("run_id and run_attempt must be positive numeric values")
    if retention_days is not None and (
        not isinstance(retention_days, int) or isinstance(retention_days, bool)
        or not 1 <= retention_days <= 30
    ):
        raise ValueError("retention_days must be null or an integer from 1 to 30")
    if source_kind not in SOURCE_KINDS:
        raise ValueError("unsupported source_kind")
    if not isinstance(source_repo, str) or not source_repo.strip() or "/" not in source_repo:
        raise ValueError("source_repo must be owner/name")
    if not isinstance(workflow, str) or not workflow.strip():
        raise ValueError("workflow must be a non-empty name")
    manifest_path = manifest_path.resolve(strict=True)
    scene_path = scene_path.resolve(strict=True)
    data = json.loads(manifest_path.read_text(encoding="utf-8"))
    if data.get("format") != "studio-render-v0" or not isinstance(data.get("video"), dict):
        raise ValueError("not a studio-render-v0 manifest")
    data["pipeline"] = {
        "schema": "factory-run-v0",
        "source_repo": source_repo.strip(),
        "workflow": workflow.strip(),
        "source_kind": source_kind,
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
    parser.add_argument("--retention-days", type=int, default=3)
    parser.add_argument("--no-artifact-retention", action="store_true",
                        help="private outputs are committed to Gudang instead of an Actions artifact")
    parser.add_argument("--source-repo", default="chakilpun-sys/Studio-Saku")
    parser.add_argument("--workflow", default="Scene factory")
    parser.add_argument("--source-kind", choices=sorted(SOURCE_KINDS), default="public_fixture")
    args = parser.parse_args()
    retention = None if args.no_artifact_retention else args.retention_days
    data = record(
        args.manifest, args.scene, args.engine_commit, args.run_id, args.run_attempt,
        retention, args.source_repo, args.workflow, args.source_kind,
    )
    print(json.dumps({"ok": True, "scene_sha256": data["pipeline"]["scene_sha256"],
                      "engine_commit": data["pipeline"]["engine_commit"],
                      "source_kind": data["pipeline"]["source_kind"],
                      "review_status": data["review"]["status"],
                      "publishing_enabled": data["publishing"]["enabled"]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
