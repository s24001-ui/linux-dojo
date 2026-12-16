This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## デモ表示

開発環境では先生用ページを疑似データで表示します。`npm run dev` のあと `/admin` を開いてください。ログインや先生権限の設定は不要です。

```env
DOJO_DEMO_DATA=false
```

上記のように設定すると、開発環境でも通常のログイン・先生権限チェックと Supabase のデータを使います。

#### Vercel での設定

1. Vercel のプロジェクトで **Settings → Environment Variables** を開きます。
2. `DOJO_DEMO_DATA` を追加し、値を `true`、適用先を **Production** にして保存します（Previewでも使う場合はPreviewも選択）。
3. **Deployments** から最新のProductionデプロイを再デプロイします。環境変数を保存しただけでは、既存デプロイには反映されません。
4. デプロイ後に `/admin` を開きます。

有効時は生徒10名分の疑似データを使う `/admin` と `/admin/students/*` のみログイン不要で開けます。実データは表示されず、`/admin/add-admin` は先生権限が必要です。疑似データを無効にする場合は変数を削除するか `false` にして、再デプロイしてください。

## 画面変更と修正箇所

- マイページのメールアドレスは、初期状態では「非表示」です。「表示」ボタンで表示・非表示を切り替えます。
- 表示切り替えの動作や文言を変更する場合は [`components/EmailVisibility.tsx`](./components/EmailVisibility.tsx) を編集します。
- マイページで表示する位置やメールアドレスの渡し方を変更する場合は [`app/(main)/mypage/page.tsx`](./app/(main)/mypage/page.tsx) を編集します。

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
