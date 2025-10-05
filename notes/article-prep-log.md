# Article Prep Log

## Context
- Article: Docker Compose で React×Express×Prisma×PostgreSQL を繋ぐ環境構築チュートリアル
- Goal: 読者が `docker compose up -d` でフロントからデータ表示まで確認できる状態を再現できるようにする

## タスクブレイクダウン

### 導入
- [x] ゴールを簡潔に説明するテキストのドラフトを書く
- [ ] 完成イメージのスクリーンショット取得手順メモを用意する
- [x] 学べるポイント（3点）を箇条書きで整理する

### 前提と準備物
- [x] 想定読者の前提知識と非対象読者の説明を文章化する
- [x] 必要ツール（Docker / Docker Compose / Node.js）のバージョン確認コマンドをまとめる
- [x] 事前にインストールすべきものがある場合の補足を書き添える

### プロジェクト全体像
- [x] 主要ファイルに絞ったディレクトリ構成を整理する
- [x] コンテナ（web/api/db）の役割説明と起動順の意図をまとめる
- [x] 主要ファイル（`.env`, `Dockercompose.yml`, `Dockerfile`, `prisma/`, `src/`）の役割まとめを作成する

### ステップ1: リポジトリ初期化とベース設定
- [x] `npm create vite@latest` で React + TypeScript プロジェクトを生成する手順を書く
- [x] `npm run dev` でローカル Vite サーバーが立ち上がる確認手順を記載する
- [ ] 初期状態のディレクトリ構成や主要設定ファイルの補足を加える

### ステップ2: Docker 基盤づくり（web コンテナ）
- [x] `Dockerfile` の内容を示し、各行の役割を簡潔に解説する
- [x] `Dockercompose.yml` に `web` サービスを追加する手順と要点を書く
- [x] `docker compose up -d web`（または `docker compose up -d`）で Vite が 5173 で動作する疎通確認手順を書く
- [x] ローカルとのボリューム共有やホットリロードの確認ポイントをメモする

### ステップ3: PostgreSQL × Prisma 設定
- [x] Compose に `db` サービスを追加し、各設定（ユーザー・DB名・ボリューム・ヘルスチェック）を解説する
- [x] Prisma 関連パッケージをインストールするコマンドと意図を書く
- [x] `.env` の `DATABASE_URL` を設定し、`env("DATABASE_URL")` の参照仕組みを説明する
- [x] `schema.prisma` にタスクモデルを定義する流れと役割を記載する
- [x] `npx prisma db push`（または migrate）でスキーマを反映する手順を書く
- [x] `docker compose logs db` で DB 起動を確認し、React 側が引き続き動くことをチェックする

### ステップ4: Express API 実装
- [x] Compose の `api` サービスを追加し、環境変数や depends_on の意図を解説する
- [x] `src/server/server.js` のベース（`express.json`, `cors`, `app.listen`）を説明する
- [x] `GET /api/tasks` エンドポイントを実装し、Prisma 連携部分を解説する
- [x] `prisma/seed.js` で初期データを投入する流れをまとめる

### ステップ5: React フロントエンドから API を呼ぶ
- [x] `src/API/index.ts` の fetch ラッパーと URL 切り替えの仕組みを書く
- [x] `src/App.tsx` の変更点（データ取得・状態管理・描画）を解説する
- [x] 必要に応じて CSS の微調整ポイントを記述する

### ステップ6: Docker Compose で一気に起動
- [x] `docker compose up -d` で 3 サービスを同時に起動する手順と確認項目を書く
- [x] `http://localhost:5173` で Prisma から取得したデータが表示されることを確認する
- [x] 完成状態の GIF を貼る位置と説明文を用意する

### まとめ・仕上げ
- [ ] 学びの振り返りと次のステップ案をまとめる
- [ ] 想定されるはまりどころ（Prisma Client 配置ミスなど）を補足欄で触れる
- [ ] 参考リンクや追加学習リソースを列挙する
- [ ] 記事全体の所要時間・難易度の目安を追記する

### メタタスク
- [ ] 各タスクの進捗管理（チェックボックス更新）
- [ ] スクショや GIF の必要数・内容を整理する
- [ ] 記事公開前のセルフレビュー観点（環境再現性、コマンド動作確認項目）を作る
