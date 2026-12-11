#!/bin/sh
# What Cloudflare runs to build the site when the main branch changes. Its
# build image has Bun and no Rust, and the viewer, the implementation and
# the samples are in submodules.
set -e
cd "$(dirname "$0")"
git submodule update --init --recursive
if ! command -v cargo >/dev/null; then
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
  . "$HOME/.cargo/env"
fi
rustup target add wasm32-unknown-unknown
bun run site
