#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then npm ci; fi
node build.mjs
if [ -f .env ]; then
  exec node --env-file=.env server.mjs
else
  exec node server.mjs
fi
