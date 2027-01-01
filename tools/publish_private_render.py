#!/usr/bin/env python3
"""Commit a private render into Studio-Saku-Gudang without public artifacts.

Uses a fine-grained token supplied by the workflow secret GUDANG_TOKEN. Only generic
destination paths and commit metadata are printed. Video/dialogue bytes never go
to a public Actions artifact or log.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path


def target_paths(run_id: str, run_attempt: int) -> dict[str, str]:
    if not run_id.isdigit() or run_attempt < 1:
        raise ValueError("run id and attempt must be positive numeric values")
    prefix = f"renders/run-{run_id}-{run_attempt}"
    return {"video": f"{prefix}/scene.mp4", "manifest": f"{prefix}/scene.mp4.manifest.json"}


def build_entries(video: Path, manifest: Path, run_id: str, run_attempt: int) -> list[dict[str, object]]:
    destinations = target_paths(run_id, run_attempt)
    entries: list[dict[str, object]] = []
    for key, source in (("video", video), ("manifest", manifest)):
        path = source.resolve(strict=True)
        if not path.is_file():
            raise ValueError("render output is not a regular file")
        entries.append({"path": destinations[key], "bytes": path.read_bytes()})
    if b"studio-render-v0" not in entries[1]["bytes"]:
        raise ValueError("manifest format is not studio-render-v0")
    return entries


class GitHubAPI:
    def __init__(self, token: str, api_url: str = "https://api.github.com") -> None:
        if not token:
            raise ValueError("missing GitHub token")
        self.token = token
        self.api_url = api_url.rstrip("/")

    def request(self, method: str, endpoint: str, payload: dict | None = None) -> dict:
        body = None if payload is None else json.dumps(payload).encode("utf-8")
        request = urllib.request.Request(
            self.api_url + endpoint,
            data=body,
            method=method,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.token}",
                "Content-Type": "application/json",
                "User-Agent": "studio-saku-factory",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        )
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            # Do not echo response bodies; repositories may include private metadata.
            raise RuntimeError(f"GitHub API failed with HTTP {exc.code}") from None
        except urllib.error.URLError:
            raise RuntimeError("GitHub API network failure") from None


def publish(token: str, repo: str, branch: str, entries: list[dict[str, object]], message: str) -> dict:
    api = GitHubAPI(token)
    ref = api.request("GET", f"/repos/{repo}/git/ref/heads/{branch}")
    head_sha = ref["object"]["sha"]
    head = api.request("GET", f"/repos/{repo}/git/commits/{head_sha}")
    tree_entries = []
    for entry in entries:
        content: bytes = entry["bytes"]  # type: ignore[assignment]
        blob = api.request(
            "POST",
            f"/repos/{repo}/git/blobs",
            {"content": base64.b64encode(content).decode("ascii"), "encoding": "base64"},
        )
        tree_entries.append({
            "path": entry["path"], "mode": "100644", "type": "blob", "sha": blob["sha"],
        })
    tree = api.request(
        "POST", f"/repos/{repo}/git/trees",
        {"base_tree": head["tree"]["sha"], "tree": tree_entries},
    )
    commit = api.request(
        "POST", f"/repos/{repo}/git/commits",
        {"message": message, "tree": tree["sha"], "parents": [head_sha]},
    )
    api.request(
        "PATCH", f"/repos/{repo}/git/refs/heads/{branch}",
        {"sha": commit["sha"], "force": False},
    )
    return {"ok": True, "repo": repo, "branch": branch, "commit": commit["sha"],
            "files": [entry["path"] for entry in entries]}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--video", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--run-attempt", type=int, required=True)
    parser.add_argument("--repo", default="chakilpun-sys/Studio-Saku-Gudang")
    parser.add_argument("--branch", default="main")
    args = parser.parse_args()
    try:
        token = os.environ.get("GUDANG_TOKEN", "")
        entries = build_entries(args.video, args.manifest, args.run_id, args.run_attempt)
        result = publish(token, args.repo, args.branch, entries,
                         f"Add private render run {args.run_id} attempt {args.run_attempt}")
    except Exception as exc:
        print(f"private publish failed (details redacted: {type(exc).__name__})", file=sys.stderr)
        return 1
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
