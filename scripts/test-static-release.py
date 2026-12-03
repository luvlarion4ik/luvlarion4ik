"""Exercise the same publish and rollback entry point used on the VPS."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest


class StaticReleaseTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.site = root / "site"
        self.live = self.site / "dist"
        self.web = root / "www"
        self.web.mkdir()
        self.release = root / "release"
        self.manifest = {
            "commit": "d" * 40, "roots": {"ru": "dist/ru", "en": "dist/en"},
            "urls": {"ru": "https://devlarion.ru/", "en": "https://devlarion.com/"}, "files": [],
        }
        for locale in ("ru", "en", "en/de", "en/fr", "en/es"):
            for tree, text in ((self.live, "previous"), (self.release / "dist", "candidate")):
                path = tree / locale / 'index.html'
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(text)
            self.manifest["files"].append({"path": f"dist/{locale}/index.html",
                                           "sha256": hashlib.sha256(b"candidate").hexdigest()})
        (self.release / "manifest.json").write_text(json.dumps(self.manifest))
        self.ru = self.web / "classic"
        self.ru.symlink_to(self.live / "ru")
        self.en = self.web / "com"
        self.en.symlink_to(self.live / "en")
        self.motion = self.web / "motion"
        self.motion.mkdir()
        (self.motion / "index.html").write_text("another site")

    def deploy(self, action, target, *options):
        script = Path(__file__).resolve().parents[1] / "deploy/deploy.sh"
        return subprocess.run([script, action, target, "--site-root", self.site, "--web-root", self.web, *options],
                              text=True, capture_output=True)

    def test_plan_publish_both_and_restore(self):
        result = self.deploy("plan", self.release)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse((self.site / ".static-releases").exists())
        self.assertEqual((self.ru / "index.html").read_text(), "previous")
        result = self.deploy("apply", self.release)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual((self.ru / "index.html").read_text(), "candidate")
        self.assertEqual((self.en / "fr/index.html").read_text(), "candidate")
        backup = result.stdout.split()[-1]
        result = self.deploy("rollback", backup)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual((self.ru / "index.html").read_text(), "previous")
        self.assertEqual((self.en / "fr/index.html").read_text(), "previous")
        self.assertEqual((self.motion / "index.html").read_text(), "another site")
        self.assertNotEqual(self.deploy("rollback", backup).returncode, 0)

    def test_pruning_requires_verified_previous_inventory(self):
        retired = self.en / "retired.html"
        retired.write_text("retired")
        self.assertNotEqual(self.deploy("apply", self.release).returncode, 0)
        self.assertEqual(retired.read_text(), "retired")
        previous = self.release.parent / "previous.json"
        files = [{"path": "dist/" + path.relative_to(self.live).as_posix(),
                  "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}
                 for path in self.live.rglob("*") if path.is_file()]
        previous.write_text(json.dumps({**self.manifest, "files": files}))
        result = self.deploy("apply", self.release, "--previous-manifest", previous)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(retired.exists())

    def test_wrong_root_or_tampered_asset_keeps_live_tree(self):
        self.en.unlink()
        self.en.symlink_to(self.motion)
        self.assertNotEqual(self.deploy("apply", self.release).returncode, 0)
        self.en.unlink()
        self.en.symlink_to(self.live / "en")
        (self.release / "dist/en/index.html").write_text("changed after packaging")
        self.assertNotEqual(self.deploy("apply", self.release).returncode, 0)
        self.assertEqual((self.en / "index.html").read_text(), "previous")


if __name__ == "__main__":
    unittest.main()
