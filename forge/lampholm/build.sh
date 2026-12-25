#!/bin/bash
# build.sh [--look PREFIX] [pieces...] : builds them into out/ (everything without a name, in parts side by side)
cd "$(dirname "$0")"; run() { "${BLENDER:-$HOME/.local/bin/blender}" -b --python-exit-code 1 -P build.py -- "${TOOLKIT:-$HOME/github/osrs-asset-process/asset-process}" "$@" 2>&1 | grep -vE "^Blender|^$|Saved|Time:|^Fra:"; }
if [ $# -gt 0 ]; then run "$@"; else N=${PARTS:-6}; for ((k = 0; k < N; k++)); do run --part $k/$N & done; wait; fi
