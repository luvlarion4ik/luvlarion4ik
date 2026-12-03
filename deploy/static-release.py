"""Publish the static RU and COM sites by exchanging their shared directory."""
import argparse
import ctypes
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import stat
import sys
import tempfile


def inventory(root):
    result = {}
    for path in root.rglob("*"):
        mode = path.lstat().st_mode
        if stat.S_ISDIR(mode):
            continue
        if not stat.S_ISREG(mode):
            raise ValueError(f"Unexpected non-regular file in site tree: {path}")
        result[path.relative_to(root).as_posix()] = path
    return result


def file_hash(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def read_manifest(path):
    data = json.loads(path.read_text())
    if data["roots"] != {"en": "dist/en", "ru": "dist/ru"} or any(
        data["urls"][key] != url for key, url in
        (("ru", "https://devlarion.ru/"), ("en", "https://devlarion.com/"))
    ):
        raise ValueError("This host requires production canonical URLs and both locale roots")
    if not re.fullmatch(r"[a-f0-9]{40}", data["commit"]):
        raise ValueError("Invalid source revision")
    entries = {item["path"][5:]: item["sha256"] for item in data["files"]
               if item["path"].startswith("dist/")}
    for home in ("ru/index.html", "en/index.html", "en/es/index.html", "en/de/index.html", "en/fr/index.html"):
        if home not in entries:
            raise ValueError(f"Incomplete release: {home}")
    return data["commit"], entries


def verify_files(files, expected):
    if files.keys() != expected.keys():
        raise ValueError(f"File inventory differs: {sorted(files.keys() ^ expected.keys())[:8]}")
    for name, path in files.items():
        if file_hash(path) != expected[name]:
            raise ValueError(f"SHA-256 mismatch: {path}")


def exchange(one, two):
    libc = ctypes.CDLL(None, use_errno=True)
    if sys.platform == "darwin":
        status = libc.renamex_np(os.fsencode(one), os.fsencode(two), 2)
    else:
        status = libc.renameat2(-100, os.fsencode(one), -100, os.fsencode(two), 2)
    if status:
        raise OSError(ctypes.get_errno(), "Atomic exchange failed")


def roots(site, web):
    live = site / "dist"
    if live.is_symlink() or not live.is_dir():
        raise ValueError(f"Expected a concrete directory: {live}")
    for alias, lang in (("classic", "ru"), ("com", "en")):
        target = web / alias
        if not target.is_symlink() or target.resolve(strict=True) != live / lang:
            raise ValueError(f"Unexpected Nginx root: {target}; expected {live / lang}")
    return live


def directory_id(path):
    info = path.stat()
    return [info.st_dev, info.st_ino]


def plan(release, live, previous):
    if release.is_relative_to(live):
        raise ValueError("Keep the uploaded release outside public document roots")
    revision, expected = read_manifest(release / "manifest.json")
    verify_files(inventory(release / "dist"), expected)
    active = inventory(live)
    removals = sorted(active.keys() - expected.keys())
    if previous:
        _, previous_files = read_manifest(previous)
        verify_files(active, previous_files)
    elif removals:
        raise ValueError(f"To remove {len(removals)} live files, supply --previous-manifest matching the current site; first: {removals[:3]}")
    print(f"{revision}: {len(expected)} verified static files, {len(removals)} removals; {live}/{{ru,en}}", flush=True)
    return revision, expected


def run():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("plan", "apply", "rollback"))
    parser.add_argument("target", help="uploaded release directory, or backup ID for rollback")
    parser.add_argument("--previous-manifest", type=Path, help="verify current files before replacing or retiring them")
    parser.add_argument("--site-root", type=Path, default=Path("/opt/devlarion/classic"))
    parser.add_argument("--web-root", type=Path, default=Path("/var/www/devlarion"))
    args = parser.parse_args()
    site = args.site_root.resolve(strict=True)
    live = roots(site, args.web_root)
    if args.action == "plan":
        plan(Path(args.target).resolve(strict=True), live, args.previous_manifest)
        return
    store = site / ".static-releases"
    store.mkdir(mode=0o700, exist_ok=True)
    with (store / ".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if args.action == "rollback":
            if not re.fullmatch(r"[0-9a-f]{12}-[a-z0-9_]{8}", args.target):
                raise ValueError("Invalid backup ID")
            backup = store / args.target
            state = json.loads((backup / "exchange.json").read_text())
            if directory_id(live) != state["new"] or directory_id(backup / "dist") != state["old"]:
                raise ValueError("The live directory is no longer the release recorded by this backup")
            exchange(live, backup / "dist")
            print(f"Restored both previous site roots from {backup.name}")
            return

        release = Path(args.target).resolve(strict=True)
        revision, expected = plan(release, live, args.previous_manifest)
        backup = Path(tempfile.mkdtemp(prefix=revision[:12] + "-", dir=store))
        staged = backup / "dist"
        try:
            shutil.copytree(release / "dist", staged)
            verify_files(inventory(staged), expected)
            for path in [staged, *staged.rglob("*")]:
                # The editor rebuilds dist as the existing web service user.
                owner = (live / path.relative_to(staged).parts[0] if path != staged else live).stat()
                os.chown(path, owner.st_uid, owner.st_gid)
                path.chmod(0o755 if path.is_dir() else 0o644)
            state = {"old": directory_id(live), "new": directory_id(staged)}
            (backup / "exchange.json").write_text(json.dumps(state))
            exchange(live, staged)
        except Exception:
            # After an exchange the directory contains the permanent rollback copy.
            if not (backup / "exchange.json").exists() or directory_id(live) != state["new"]:
                shutil.rmtree(backup)
            raise
        print(f"Published {revision}. Roll back with: deploy/deploy.sh rollback {backup.name}")


if __name__ == "__main__":
    try:
        run()
    except (OSError, ValueError, KeyError) as error:
        sys.exit(str(error))
