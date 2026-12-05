#!/usr/bin/env python3
"""Reproduce the ad-free, SDK-free Basic Launch game ZIP."""
from pathlib import Path
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
output = Path(sys.argv[1] if len(sys.argv) > 1 else 'test-output/Lantern-Bastion-CrazyGames-Game.zip').resolve()
html = (root/'index.html').read_text(encoding='utf-8').replace('<html lang="zh-Hant">','<html lang="en" data-default-lang="en">',1)
assert 'data-default-lang="en"' in html
output.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=7) as archive:
    archive.writestr('index.html', html)
    for name in ['ui.css', 'dist/bundle.js','LICENSES.txt']:
        archive.write(root/name,name)
    for directory in ['assets','vendor']:
        for child in sorted((root/directory).rglob('*')):
            if child.is_file():
                archive.write(child,child.relative_to(root).as_posix())
with zipfile.ZipFile(output) as archive:
    entries=archive.infolist()
    size=sum(x.file_size for x in entries)
    assert len(entries)<=1500 and size<=50_000_000 and archive.testzip() is None
    print(f'{output.name}: {len(entries)} files, {size:,} bytes unpacked; root index, en default')
