#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b -t 5 --factory-startup --python-exit-code 1 --python "blender/scripts/$1.py"
