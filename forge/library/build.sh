#!/bin/bash
# build.sh [creatures or themes...] : builds them into out/ (everything without a name)
cd "$(dirname "$0")"; exec "${BLENDER:-$HOME/.local/bin/blender}" -b --python-exit-code 1 -P build.py -- "${TOOLKIT:-$HOME/github/osrs-asset-process/asset-process}" "$@"
