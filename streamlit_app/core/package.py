"""Builds the installable extension zip from the files in this repo."""

from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
INCLUDE = ["manifest.json", "src", "assets/icons"]
SKIP = {"icon512.png"}


def extension_version() -> str:
    return json.loads((ROOT / "manifest.json").read_text())["version"]


def build_extension_zip() -> bytes:
    """Zips manifest.json, src/ and the icons, which is all Chrome needs."""
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for item in INCLUDE:
            path = ROOT / item
            files = [path] if path.is_file() else sorted(p for p in path.rglob("*") if p.is_file())
            for f in files:
                if f.name in SKIP or f.name.startswith("."):
                    continue
                zf.write(f, Path("screen-time-tracker") / f.relative_to(ROOT))
    return buf.getvalue()
