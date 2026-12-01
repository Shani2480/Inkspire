#!/usr/bin/env bash
# Prints the `tauri build` option that makes the signed update files (docs/release.md, "Updates"), when the updater
# key is there; nothing otherwise, so a build without the key (a fork, a local build) still makes its installers.
if [ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ]; then
  echo "--config"
  echo '{"bundle":{"createUpdaterArtifacts":true}}'
fi
