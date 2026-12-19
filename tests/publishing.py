"""Exercise the real Pages assembler without a network or GitHub token."""
import io
import json
import os
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ASSEMBLER = Path("scripts/assemble.py").resolve()
REPO = "example/app"


class Publishing(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(tmp.name)
        env = patch.dict(os.environ, GITHUB_REPOSITORY=REPO, GITHUB_EVENT_PATH="event.json")
        env.start()
        self.addCleanup(env.stop)
        self.stable = dict(id=1, run_number=1, event="push", conclusion="success",
                           head_repository={"full_name": REPO}, head_branch="main", head_sha="stable")
        self.preview = dict(self.stable, id=2, run_number=2, event="pull_request",
                            head_branch="fix", head_sha="tip", pull_requests=[{"number": 7}])
        self.pr = dict(number=7, head=dict(repo={"full_name": REPO}, ref="fix", sha="tip"))
        self.pulls = [self.pr]
        self.runs = [self.stable, self.preview]
        self.entry = "index.html"

    def api(self, cmd):
        path = cmd[-1].removeprefix("repos/example/app/")
        if path.startswith("actions/workflows/"):
            return json.dumps({"workflow_runs": self.runs})
        if path.startswith("pulls?"):
            return json.dumps(self.pulls)
        if path.endswith("/artifacts"):
            return json.dumps({"artifacts": [dict(name="tested-site", expired=False,
                               size_in_bytes=512, id=int(path.split("/")[2]))]})
        self.assertRegex(path, r"^actions/artifacts/[12]/zip$")
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as archive:
            archive.writestr(self.entry, path.split("/")[2])
        return buf.getvalue()

    def assemble(self, event):
        Path("event.json").write_text(json.dumps({"workflow_run": event}))
        with patch("subprocess.check_output", side_effect=self.api):
            runpy.run_path(str(ASSEMBLER))

    def test_completed_run_precedes_search_index(self):
        self.runs = []
        self.pulls = []
        self.assemble(self.stable)
        self.assertEqual(Path("_site/index.html").read_text(), "1")

    def test_current_preview_is_separate(self):
        self.assemble(self.preview)
        self.assertEqual(Path("_site/index.html").read_text(), "1")
        self.assertEqual(Path("_site/beta/pr-7/index.html").read_text(), "2")
        self.assertIn("PR #7", Path("_site/beta/index.html").read_text())

    def test_closed_preview_is_omitted_from_fresh_build(self):
        self.pulls = []
        self.assemble(dict(self.preview, id=3, run_number=3))
        self.assertNotIn("pr-7", Path("_site/beta/index.html").read_text())
        self.assertFalse(Path("_site/beta/pr-7").exists())

    def test_newer_head_and_external_fork_are_excluded(self):
        self.pr["head"]["sha"] = "untested"
        self.pulls.append(dict(number=8, head=dict(repo={"full_name": "other/fork"}, ref="fix", sha="tip")))
        self.assemble(self.stable)
        self.assertEqual(list(Path("_site/beta").iterdir()), [Path("_site/beta/index.html")])

    def test_invalid_archive_path_is_rejected(self):
        self.entry = "../unwanted"
        with self.assertRaisesRegex(ValueError, "Unsafe path"):
            self.assemble(self.stable)
        self.assertFalse(Path("unwanted").exists())


if __name__ == "__main__":
    unittest.main()
