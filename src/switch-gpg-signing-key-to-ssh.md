+++
title = "Git 署名に SSH 鍵を使う"
date = 2027-01-02T20:00:00+09:00
+++

会社の経営情報を Git で管理するということをしている。

https://being-i.sh/blog/managing-company-information-on-github

様々な記録の署名に GPG 鍵を使っていたんだが、ローカルに鍵置いとくと抜かれる時代になったということでいろいろ考えた結果、1Password で SSH 鍵を管理してそれで署名するのが最善と判断した。GPG 使ってたのはそういうもんという思い込みくらいで特に理由はなかったので、この機会に見直し。

## 設定方法

### 1Password で SSH 鍵を作る

1. `+New Item` から `SSH Key` を選ぶ
2. わかりやすいタイトルをいれる
3. `Add Private Key` から `Generate a New Key` を選ぶ
4. Key Type `RSA` を選ぶ
5. Bit Length `4096` にする
6. `Generate` を押す

できた鍵の `public key` はあとで使う。

### 1Password を設定する

次を参考に 1Password の SSH エージェントを立ち上げる。

https://www.1password.dev/ssh/get-started

### Git を設定する

Git の設定で次を入れる。今の時代、基本全部 commit は署名したほうがいいのでこうしてしまう。

```ini,name=~/.config/git/config
[user]
  # 1Password からコピペする
  signingkey = <1Password public key>

[commit]
  gpgsign = true

[gpg]
  format = ssh
[gpg "ssh"]
  program = "/Applications/1Password.app/Contents/MacOS/op-ssh-sign"
```

メールアドレスなど変えたい場合だけ `includeIf` を使う。Git 設定ファイルの末尾に次を追加。

```ini,name=~/.config/git/config
[includeIf "hasconfig:remote.*.url:git@github.com:<org name>/**"]
  path = ~/.config/git/<company-name>
[includeIf "hasconfig:remote.*.url:https://github.com/<org name>/**"]
  path = ~/.config/git/<company-name>
```

で、読み込む先のファイルをこう。

```ini,name=~/.config/git/<company-name>
[user]
    email = <your company email>
```

### GitHub を設定する

次を参考にさっき作った SSH public key を署名用として GitHub へ登録する。

https://docs.github.com/ja/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account

さらに vigilant mode をオンにする。

https://docs.github.com/ja/authentication/managing-commit-signature-verification/displaying-verification-statuses-for-all-of-your-commits

### リポジトリー設定

すべてのリポジトリーで commit への署名を必須とするルールを有効化する。

https://docs.github.com/ja/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#require-signed-commits

Team 以上のプランであれば Organization 内の全リポジトリーに共通 ruleset をあてられるので利用すると漏れがなくなる上に手間が省けて良い。

https://docs.github.com/ja/enterprise-cloud@latest/organizations/managing-organization-settings/creating-rulesets-for-repositories-in-your-organization

## 変えた理由と今後

次の状況から、ローカル管理の GPG 鍵はマズいということはわかっていた。

- 2025 年からローカルファイルが抜き取られる可能性があったこと
- 2026 年 9 月からインシデントが多くなってきたこと
- [2026 年 12 月の共同声明](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4687735/usg-follow-up-joint-statement-on-post-quantum-cryptography/)で Ed25519 が置換対象として指定された

じゃあどうしようか、と考えたときに、利便性として 1Password などセキュアに端末間で共有できるものベースが望ましい。[1Password のインシデント](https://1password.com/blog/update-on-nov-2026-security-incident)によって、逆に仕組みが頑健とわかったのでそのままでいいと判断した。

ただ、2026 年末時点で 1Password で使えるのは Ed25519 と RSA だけだったので、暫定で RSA 4096 を選び、耐量子暗号のサポートを待つ、という戦略を取ることにした。GitHub もサポートしないと乗り換えられないのでそちらもウォッチ。
