+++
title = "React Native が symlink 解決できるようになっていた件"
date = 2024-07-20

[taxonomies]
tags = ["reactnative"]
authors = ["takagi-kensuke"]
+++

React Native が使っている Metro が v0.72 系以降で symlink を解決できるようになっていた。

https://reactnative.dev/blog/2023/06/21/0.72-metro-package-exports-symlinks

v0.72 では自分で有効化しないと使えないが、 v0.73 でデフォルト有効化された。

https://reactnative.dev/blog/2023/12/06/0.73-debugging-improvements-stable-symlinks

これでもう各パッケージごとに `node_modules` を作るための設定が必要なくなる。

monorepo など依存の実体がプロジェクト内にない場合は [metro.config.js で `watchFolders` を定義](https://reactnative.dev/blog/2023/12/06/0.73-debugging-improvements-stable-symlinks#monorepo-workarounds)してやるとよい。

https://being-i.sh/blog/react-native-in-monorepo/
