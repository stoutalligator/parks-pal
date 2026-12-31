"""Renders and uploads every park's map squares, four parks at a time: python all-maps.py
Safe to run again: parks already uploaded are left alone (delete work/tiles/<park> to redo one)."""
import json
import subprocess
from concurrent.futures import ProcessPoolExecutor, as_completed

import basemap
import tiles
from hikes_common import HERE, ROOT


def one(park, trails):
    folder = tiles.OUT / park
    if (folder / 'uploaded').exists():
        return 'already uploaded'
    if not (folder / 'manifest.json').exists():
        tiles.make(park, trails)
    done = subprocess.run(['node', '--env-file=.env', 'scripts/nps-trails/upload-maps.mjs', park], cwd=ROOT, capture_output=True, text=True)
    if done.returncode:
        raise RuntimeError(done.stderr.strip()[-300:])
    (folder / 'uploaded').touch()
    return done.stdout.strip().splitlines()[-1]


def main():
    every = json.loads((HERE / 'app-trails.json').read_text(encoding='utf-8'))
    for t in every:
        if isinstance(t['line'], str):
            t['line'] = json.loads(t['line'])
    parks = {p: [t for t in every if t['parkId'] == p] for p in {t['parkId'] for t in every} | set(basemap.BARE)}
    failed = []
    with ProcessPoolExecutor(4) as pool:
        # Small parks first, so most of them are usable early.
        jobs = {pool.submit(one, p, parks[p]): p for p in sorted(parks, key=lambda p: len(parks[p]))}
        for n, job in enumerate(as_completed(jobs), 1):
            try:
                print(f'[{n}/{len(jobs)}]', jobs[job], job.result(), flush=True)
            except Exception as e:
                failed.append(jobs[job])
                print(f'[{n}/{len(jobs)}] FAILED', jobs[job], str(e)[:300], flush=True)
    print('done; failed:', failed or 'none', flush=True)


if __name__ == '__main__':
    main()
