#!/bin/sh
set -e

# CI (Cloudflare Workers Builds) には mise が無いので入れる。
# バージョンはローカルと揃えて固定する。インストーラーは固定バージョンの
# checksum を GitHub Releases の SHASUMS256.txt と照合する。
if [ -n "$CI" ]; then
  curl -fsSL https://mise.run | MISE_VERSION=v2026.11.15 sh
  export PATH="${MISE_INSTALL_PATH:+$(dirname "$MISE_INSTALL_PATH"):}$HOME/.local/bin:$PATH"
  # ビルドイメージのホームにある .tool-versions (ruby, go, hugo など) を読ませない。
  # mise.toml の [settings] では効かないので環境変数で渡す。
  export MISE_OVERRIDE_TOOL_VERSIONS_FILENAMES=none
  mise install --locked
fi

PRODUCTION_BRANCH="main"

# プレビューの URL はビルド時に決まらないので、ホスト名のない base_url でどのホストでも動くようにする
if [ -n "$WORKERS_CI_BRANCH" ] && [ "$WORKERS_CI_BRANCH" != "$PRODUCTION_BRANCH" ]; then
  mise run build --base-url /blog
else
  mise run build
fi
