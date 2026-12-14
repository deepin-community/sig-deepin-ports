#!/usr/bin/env python3
"""Generate the merged image index for deepin-ports.

This script is intended to run from cron on the repository server.  It walks
the cdimage tree locally (no SSH) and writes a single ``images.json`` next to
the date directories, which is then served directly by nginx:

    <cdimage>/images.json

Filename grammar understood by the parser::

    deepin-<release>-<edition>[-<variant>]-<arch>-<device>[-<device>...]-<YYYYMMDD>-<HHMMSS>.<ext>

Examples::

    deepin-25-crimson-preview-riscv64-k1-20260514-112052.tar.xz
    deepin-25-crimson-preview-riscv64-k1-cloud-20250806-180508.tar.xz
    deepin-25-crimson-preview-arm64-qcom-20260818-144621.tar.xz
    deepin-23-beige-preview-riscv64-20250107-145422.iso
    deepin-next-crimson-preview-riscv64-k3-20260914-102252.tar.xz

The arch is taken from the parent directory (falling back to a known token in
the filename), so new architectures do not need a code change.  Images with
no usable arch are skipped with a warning instead of being silently
misclassified.

Crontab example (avoid overlapping runs with flock(1), or rely on the
built-in lock)::

    */10 * * * * /usr/bin/python3 /path/to/update-imagelist.py >>/var/log/update-imagelist.log 2>&1

The web frontend fetches this file from a different origin, so nginx should
serve it as application/json with a suitable CORS header, for example::

    location = /repo/deepin/deepin-ports/cdimage/images.json {
        default_type application/json;
        add_header Access-Control-Allow-Origin "*";
        add_header Cache-Control "public, max-age=300";
    }
"""

from __future__ import annotations

import argparse
import fcntl
import json
import logging
import os
import re
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

DEFAULT_CDIMAGE = Path("/storage/repos/deepin-ports/cdimage")
DEFAULT_BASE_URL = "https://ci.deepin.com/repo/deepin/deepin-ports/cdimage"
DEFAULT_OUTPUT_NAME = "images.json"
DEFAULT_LOCK_FILE = Path("/tmp/update-imagelist.lock")

# Architectures that may appear as a filename token.  Add new ones here only
# if they could also appear inside a release/edition name (very unlikely).
KNOWN_ARCHES = {
    "amd64",
    "arm64",
    "armhf",
    "i386",
    "loong64",
    "loongarch64",
    "mips64el",
    "ppc64el",
    "riscv64",
    "s390x",
    "x86_64",
}

IMAGE_SUFFIXES = (
    ".iso",
    ".img",
    ".img.gz",
    ".img.xz",
    ".raw",
    ".raw.xz",
    ".tar.bz2",
    ".tar.gz",
    ".tar.xz",
    ".tar.zst",
)

DATE_DIR_RE = re.compile(r"^\d{8}$")
NAME_RE = re.compile(
    r"^(?P<stem>.+)-(?P<date>\d{8})-(?P<time>\d{6})(?P<ext>(?:\.[^.]+)+)$"
)

log = logging.getLogger("update-imagelist")


class ImageError(ValueError):
    """Raised when a file cannot be turned into an index entry."""


def parse_image(path: Path, date_dir: str, arch_dir: str) -> dict[str, str]:
    """Parse one image file into an index entry."""
    match = NAME_RE.match(path.name)
    if not match:
        raise ImageError("filename does not match <name>-<YYYYMMDD>-<HHMMSS>.<ext>")

    stem = match.group("stem")
    date = match.group("date")
    time = match.group("time")
    ext = match.group("ext").lower()

    if ext not in IMAGE_SUFFIXES:
        raise ImageError(f"unsupported image extension {ext!r}")

    try:
        datetime.strptime(date + time, "%Y%m%d%H%M%S")
    except ValueError as exc:
        raise ImageError(f"invalid build timestamp {date}-{time}") from exc

    body = stem[len("deepin-") :] if stem.startswith("deepin-") else stem
    parts = body.split("-")

    # The directory is authoritative: a new arch can be published by creating
    # <date>/<arch>/ without touching this script.
    arch = arch_dir
    try:
        arch_index = parts.index(arch)
    except ValueError:
        arch_index = next(
            (i for i, part in enumerate(parts) if part in KNOWN_ARCHES), -1
        )
        if arch_index < 0:
            raise ImageError(
                f"no architecture token in {stem!r} (directory {arch_dir!r})"
            )
        arch = parts[arch_index]

    image_type = "-".join(parts[:arch_index])
    device = "-".join(parts[arch_index + 1 :]) or "generic"

    if not image_type:
        raise ImageError("empty image type")

    # The directory is the authoritative URL path; a mismatch usually means a
    # build was copied to the wrong arch directory.  Keep the file but make the
    # problem visible in the cron log.
    if arch_dir and arch != arch_dir:
        log.warning(
            "%s: filename arch %r differs from directory arch %r",
            path,
            arch,
            arch_dir,
        )
    if date != date_dir:
        # Builds that start before midnight are published in the next day's
        # directory, so this is normal; keep it available for diagnostics.
        log.debug(
            "%s: filename date %r differs from directory date %r",
            path,
            date,
            date_dir,
        )

    try:
        size = path.stat().st_size
    except OSError as exc:
        raise ImageError(f"cannot stat file: {exc}") from exc

    return {
        "type": image_type,
        "size": str(size),
        "device": device,
        "arch": arch,
        "date": f"{date}-{time}",
        "link": "",  # filled in by collect_images()
    }


def is_image_name(name: str) -> bool:
    return name.lower().endswith(IMAGE_SUFFIXES)


def collect_images(cdimage: Path, base_url: str) -> tuple[list[dict[str, str]], int]:
    """Return (entries, skipped_count) for all images under *cdimage*."""
    entries: dict[str, dict[str, str]] = {}
    skipped = 0
    scanned = 0

    for date_path in sorted(cdimage.iterdir()):
        if not date_path.is_dir() or not DATE_DIR_RE.match(date_path.name):
            continue

        for arch_path in sorted(date_path.iterdir()):
            if not arch_path.is_dir():
                continue

            for image_path in sorted(arch_path.iterdir()):
                if not image_path.is_file() or not is_image_name(image_path.name):
                    continue
                scanned += 1
                try:
                    entry = parse_image(image_path, date_path.name, arch_path.name)
                except ImageError as exc:
                    skipped += 1
                    log.warning("skipping %s: %s", image_path, exc)
                    continue

                relative = image_path.relative_to(cdimage).as_posix()
                entry["link"] = f"{base_url.rstrip('/')}/{quote(relative, safe='/')}"
                entries[entry["link"]] = entry

    result = sorted(
        entries.values(),
        key=lambda item: (
            item["date"],
            item["arch"],
            item["device"],
            item["type"],
        ),
    )
    log.info("scanned %d image files, kept %d, skipped %d", scanned, len(result), skipped)
    return result, skipped


def write_json_atomic(path: Path, data: list[dict[str, str]]) -> None:
    """Write JSON atomically with world-readable permissions for nginx."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(data, handle, ensure_ascii=False, indent=2)
            handle.write("\n")
        os.chmod(tmp_name, 0o644)
        os.replace(tmp_name, path)
    except BaseException:
        try:
            os.unlink(tmp_name)
        except FileNotFoundError:
            pass
        raise


def acquire_lock(path: Path) -> int:
    """Take an exclusive non-blocking lock so cron runs cannot overlap."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(path, os.O_CREAT | os.O_RDWR, 0o644)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        os.close(fd)
        raise SystemExit(f"another update-imagelist.py is already running ({path})")
    return fd


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Generate a merged images.json index for deepin-ports cdimage",
    )
    parser.add_argument(
        "--cdimage",
        type=Path,
        default=Path(os.environ.get("CDIMAGE_DIR", DEFAULT_CDIMAGE)),
        help=f"cdimage root (default: {DEFAULT_CDIMAGE})",
    )
    parser.add_argument(
        "--output",
        type=Path,
        help=f"output JSON path (default: <cdimage>/{DEFAULT_OUTPUT_NAME})",
    )
    parser.add_argument(
        "--base-url",
        default=os.environ.get("CDIMAGE_BASE_URL", DEFAULT_BASE_URL),
        help=f"public URL prefix used in links (default: {DEFAULT_BASE_URL})",
    )
    parser.add_argument(
        "--lock-file",
        type=Path,
        default=DEFAULT_LOCK_FILE,
        help=f"lock file used to prevent overlapping runs (default: {DEFAULT_LOCK_FILE})",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="parse and report, but do not write the output file",
    )
    parser.add_argument(
        "-v",
        "--verbose",
        action="store_true",
        help="also log every parsed image",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    logging.basicConfig(
        level=logging.DEBUG if args.verbose else logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        stream=sys.stderr,
    )

    cdimage: Path = args.cdimage
    output: Path = args.output or cdimage / DEFAULT_OUTPUT_NAME

    if not cdimage.is_dir():
        log.error("cdimage directory does not exist: %s", cdimage)
        return 1

    lock_fd = acquire_lock(args.lock_file)
    try:
        entries, _ = collect_images(cdimage, args.base_url)

        if args.verbose:
            for item in entries:
                log.debug(
                    "%(arch)s %(device)s %(type)s %(date)s %(link)s",
                    item,
                )

        if args.dry_run:
            log.info("dry run: would write %d entries to %s", len(entries), output)
        else:
            write_json_atomic(output, entries)
            log.info("wrote %d entries to %s", len(entries), output)

        return 0
    finally:
        os.close(lock_fd)


if __name__ == "__main__":
    raise SystemExit(main())
