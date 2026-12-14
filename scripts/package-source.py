#!/usr/bin/env python3
"""Create a ZIP of project sources and assets for distribution."""
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "rumah-gadang-pdikm-3d-source.zip"

EXCLUDED_DIRS = {
    "node_modules",
    "dist",
    ".git",
    ".firebase",
    "__pycache__",
    ".vite",
    "playwright-report",
    "test-results",
}
EXCLUDED_FILES = {OUTPUT.name, ".DS_Store", "Thumbs.db", "startup-error.png"}


def should_include(path: Path) -> bool:
    rel = path.relative_to(ROOT)
    if any(part in EXCLUDED_DIRS for part in rel.parts):
        return False
    if len(rel.parts) >= 2 and rel.parts[0] == "public" and rel.parts[1] == "references":
        return False
    if path.name in EXCLUDED_FILES or path.name.endswith((".zip", ".tar.gz", ".log")):
        return False
    is_environment_file = path.name == ".env" or path.name.startswith(".env.")
    if is_environment_file and path.name != ".env.example":
        return False
    return not path.is_symlink()


def main() -> None:
    files = sorted(p for p in ROOT.rglob("*") if p.is_file() and should_include(p))
    with zipfile.ZipFile(OUTPUT, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for file_path in files:
            arcname = Path("rumah-gadang-pdikm-3d") / file_path.relative_to(ROOT)
            zf.write(file_path, arcname.as_posix())
    size_kb = OUTPUT.stat().st_size / 1024
    print(f"Created {OUTPUT} ({len(files)} files, {size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
