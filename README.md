# QRコードスキャナー

ブラウザーのカメラで QR コードを読み取り、読み取り履歴を確認できる Web アプリです。TypeScript、Vite、qr-scanner を使用しています。

## ローカルで起動する

Node.js 24 と pnpm 10 を用意して、リポジトリのルートで実行します。

```sh
pnpm install
pnpm dev
```

ターミナルに表示された localhost の URL を開き、カメラの使用を許可します。別の端末から利用する場合は HTTPS で配信してください。

## 配布用にビルドする

```sh
pnpm build
pnpm preview
```

ビルドでは TypeScript の型を確認し、Vite が配布用ファイルを `dist/` に出力します。
