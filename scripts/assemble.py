"""Compose static files only. Never check out or execute PR code in this job."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

repo = os.environ["GITHUB_REPOSITORY"]
site = Path("_site")
def api(path):
    return subprocess.check_output(["gh", "api", f"repos/{repo}/{path}"])

def get(path):
    return json.loads(api(path))

def download(run_id, folder):
    items = get(f"actions/runs/{int(run_id)}/artifacts")["artifacts"]
    artifact = next((a for a in items if a["name"] == "tested-site" and not a["expired"]), None)
    if not artifact:
        return False
    if artifact["size_in_bytes"] > 35000000:
        raise ValueError("Artifact exceeds size budget")
    with tempfile.TemporaryFile() as tmp:
        tmp.write(api(f'actions/artifacts/{int(artifact["id"])}/zip'))
        with zipfile.ZipFile(tmp) as archive:
            if sum(i.file_size for i in archive.infolist()) > 60000000:
                raise ValueError("Expanded site too large")
            for member in archive.infolist():
                name = Path(member.filename)
                if name.is_absolute() or '..' in name.parts or name.parts[0] == 'beta':
                    raise ValueError("Unsafe path")
                if member.is_dir():
                    continue
                target = folder / name
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.read(member))
    if not (folder / "index.html").is_file():
        raise ValueError("No entry point")
    return True

runs = get("actions/workflows/ci.yml/runs?branch=main&status=success&per_page=30")["workflow_runs"]
stable = next(r for r in runs if r["event"] in ("push", "workflow_dispatch") and r["head_repository"]["full_name"] == repo)
if not download(stable["id"], site):
    raise SystemExit("Re-run Validate on main to refresh the stable artifact")
links = []
for pr in get("pulls?state=open&base=main&per_page=100"):
    head = pr["head"]
    if (head.get("repo") or {}).get("full_name") != repo:
        continue
    number = int(pr["number"])
    runs = get(f'actions/workflows/ci.yml/runs?event=pull_request&status=success&head_sha={head["sha"]}')["workflow_runs"]
    match = next((r for r in runs if r["head_repository"]["full_name"] == repo and
                  r["head_branch"] == head["ref"] and any(p["number"] == number for p in r["pull_requests"])), None)
    if match and download(match["id"], site / "beta" / f"pr-{number}"):
        links.append(f'<li><a href="pr-{number}/">PR #{number}</a></li>')
(site / "beta").mkdir(exist_ok=True)
(site / "beta/index.html").write_text('<!doctype html><meta name="viewport" content="width=device-width"><title>SwaySpoke previews</title><h1>Tested previews</h1><a href="../">Stable app</a><ul>' + ''.join(links) + '</ul>')
print("Stable", stable["head_sha"], "previews", len(links))
