# blog

株式会社 being-ish の[ブログ](https://being-i.sh/blog)の原稿と、ビルドの仕組みを管理する。

## 準備

テーマをサブモジュールで持つので、サブモジュールごと取得する。

```sh
git clone --recurse-submodules https://github.com/being-ish/blog.git
```

ツールは [mise](https://mise.jdx.dev/) でインストールする。

```sh
mise install
pnpm install
```

## 記事を足す

1. `src/<スラッグ>.md` を作る
    - スラッグが記事の URL `https://being-i.sh/blog/<スラッグ>/` になる
2. front matter を書く
3. 本文を書く
4. `mise run dev:local` で表示を確かめる
5. Pull Request を作る
    - `main` にマージすると公開される

front matter は次の形で書く。

```toml
+++
title = "記事の題名"
date = 2026-12-29
updated = 2026-12-30

[taxonomies]
tags = ["tag"]
authors = ["takagi-kensuke"]
+++
```

- `updated` は、公開後に内容を変えたときだけ書く
- `authors` には `zola.toml` の `extra.profiles` のキーを書く

本文の書式は `src/` の既存の記事にならう。次の点だけ、このリポジトリーに固有の決まりがある。

| 書くもの | 書き方 |
|---|---|
| 画像 | `static/images/<スラッグ>/` に置き、`/images/<スラッグ>/<ファイル名>` で参照する |
| ほかの記事へのリンク | リンク先に `@/<スラッグ>.md` を書く |
| リンクカード | 前後を空行にして、URL だけの行を書く |
| X の投稿の埋め込み | 前後を空行にして、投稿の URL だけの行を書く |

リンクカードと X の投稿は、取得したメタデータのキャッシュから表示する。足したときは `mise run fetch` を実行し、`tools/embed-gen/cache/` の変更を commit する。

自社記事へのリンクカードは、リンク先の記事の公開前には取得できない。公開のあとに `mise run fetch --refresh-failed` を実行し、キャッシュの変更を commit する。

Pull Request を作ると、Cloudflare がプレビューの URL をコメントに書く。ブログは `/blog` の下で配信するので、その URL の末尾に `blog/` を足して開く。

## コマンド

`mise tasks` で一覧を見られる。

## ライセンス

対象ごとにライセンスが異なる。

| 対象 | ライセンス |
|---|---|
| `src/` の記事、`static/images/` の画像、`static/logo.svg` のロゴ | MIT License の対象外で、株式会社 being-ish がすべての権利を持つ |
| `tools/og-image-gen/fonts/` のフォント | [SIL Open Font License 1.1](tools/og-image-gen/fonts/OFL.txt) |
| `themes/linkita/` のテーマ | サブモジュールで、[Linkita](https://github.com/salif/linkita) のライセンスに従う |
| 上の 3 行を除くすべてのファイル | [MIT License](LICENSE) |
