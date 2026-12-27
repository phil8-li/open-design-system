#!/bin/sh
set -eu
cd "$(dirname "$0")"
exec xcodegen generate --spec project.yml
