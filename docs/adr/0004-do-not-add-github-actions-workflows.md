# 0004: GitHub Actions の workflow を置かない

## ステータス

有効

## 背景

ブログは Cloudflare Workers で配信し、Cloudflare Workers Builds が Pull Request ごとにビルドしてプレビューを公開する。これに加えて、GitHub Actions でも Pull Request を検査するかを決める。

## 選択肢

### 選択肢 A: GitHub Actions でも検査する

ビルドに含まれない検査を、Pull Request で自動で実行できる。workflow と、workflow が使う action について、更新と安全性の確認が保守の作業に加わる。

### 選択肢 B: Cloudflare Workers Builds だけにする

ビルドが通ることは Pull Request ごとに確かめられる。保守の作業は増えない。

## 決定

Cloudflare Workers Builds だけにし、GitHub Actions の workflow を置かない。ビルドが通ることは Cloudflare Workers Builds で確かめられる。一方で workflow を置くと、workflow と action について、更新と安全性の確認が保守の作業に加わる。

### 選定に影響しなかった点

特になし。

## トレードオフ

Cloudflare Workers Builds のビルドに含まれない検査は、Pull Request で自動で実行されない。その検査は手元で実行する。
