# GreenFit

観葉植物の育成をサポートするWebアプリケーション。忙しい初心者のための、枯らさない植物育成パートナー。

## 機能

- 🌱 植物の登録と管理
- 📅 水やり・肥料・植え替えのスケジュール管理
- 🔍 植物の健康診断
- 💡 環境に合わせた植物の提案
- 📊 カレンダーでの予定確認

## 技術スタック

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React (アイコン)

## セットアップ

### 必要な環境

- Node.js (v18以上推奨)

### インストール

1. 依存関係のインストール:
   ```bash
   npm install
   ```

2. 環境変数の設定:
   `env.example` ファイルを `.env.local` にコピーし、実際のAPIキーを設定してください:
   ```bash
   cp env.example .env.local
   ```
   
   または、手動で `.env.local` ファイルを作成し、以下の環境変数を設定:
   ```
   VITE_RAKUTEN_APP_ID=your_rakuten_app_id
   VITE_RAKUTEN_AFFILIATE_ID=your_rakuten_affiliate_id
   ```

3. 開発サーバーの起動:
   ```bash
   npm run dev
   ```

   アプリは `http://localhost:3000` で起動します。

## ビルド

本番用のビルド:
```bash
npm run build
```

ビルド結果のプレビュー:
```bash
npm run preview
```

## プロジェクト構造

```
greenfit/
├── components/          # 再利用可能なコンポーネント
│   └── Layout.tsx      # レイアウトコンポーネント
├── screens/            # 画面コンポーネント
│   └── Onboarding.tsx  # オンボーディング画面
├── services/           # ビジネスロジック
│   ├── diagnosisEngine.ts    # 診断エンジン
│   ├── mockAiService.ts      # AIサービス（モック）
│   ├── plantDatabase.ts      # 植物データベース
│   ├── plantMatcher.ts       # 植物マッチング
│   ├── rakutenService.ts     # 楽天APIサービス
│   └── storageService.ts     # ローカルストレージサービス
├── docs/               # ドキュメント
│   ├── DESIGN_SYSTEMS.md     # デザインシステム
│   └── 要件定義書.md         # 要件定義書
├── App.tsx             # メインアプリケーション
├── types.ts            # TypeScript型定義
├── index.html          # HTMLエントリーポイント
├── index.tsx           # Reactエントリーポイント
└── vite.config.ts      # Vite設定

```

## ライセンス

Private
