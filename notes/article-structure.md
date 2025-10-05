# Article Structure Draft

1. 導入
   - ゴール紹介
   - 完成イメージ（スクショ・動作）
   - 学べることハイライト
2. 前提と準備物
   - 想定読者・前提知識
   - 必要ツールと環境チェック
3. プロジェクト全体像
   - 主要ファイルのディレクトリ構成
   - コンテナ構成と起動順
   - キーファイルの役割
4. ステップ1: リポジトリ初期化とベース設定
   - Vite + TypeScript プロジェクト作成
   - `npm run dev` でローカル確認
   - 初期ディレクトリ構成と設定の補足
5. ステップ2: Docker 基盤づくり（web コンテナ）
   - `Dockerfile` の解説
   - Compose への `web` サービス追加
   - `docker compose up -d` で Vite 疎通確認
6. ステップ3: PostgreSQL × Prisma 設定
   - Compose に `db` サービス追加
   - Prisma パッケージ導入と `.env` 設定
   - `schema.prisma` 定義と `prisma db push`
   - `docker compose logs db` で起動確認
7. ステップ4: Express API 実装
   - Compose の `api` サービス追加
   - `src/server/server.js` のベース設定とエンドポイント
   - `prisma/seed.js` による初期データ投入
8. ステップ5: React フロントエンドから API を呼ぶ
   - `src/API/index.ts` の実装ポイント
   - `src/App.tsx` のデータ取得と表示
   - UI/CSS の簡単な調整
9. ステップ6: Docker Compose で一気に起動
   - `docker compose up -d` で本番同様に起動
   - ブラウザでデータ表示を確認
   - 完成 GIF の掲載位置
10. まとめ
    - 学びの振り返り
    - 次のステップ・参考リンク
    - 想定ハマりどころの注意書き
