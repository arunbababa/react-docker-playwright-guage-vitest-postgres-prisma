# Article Draft

## 導入
Docker Compose で React・Express・Prisma・PostgreSQL をまとめて立ち上げるフルスタック環境の作り方を、一歩ずつ辿れるチュートリアルです。最終的には `docker compose up -d` を実行すると web/api/db の 3 コンテナが起動し、`http://localhost:5173` にアクセスすれば PostgreSQL から取得したタスク一覧が React の画面に描画される状態を再現します。記事内では、コマンド実行からブラウザでタスク一覧が表示されるまでの一連の流れを GIF で確認できるようにする予定です。

### 学べることのハイライト
- Docker Compose を使ってフロントエンド・バックエンド・データベースを一体で起動する手順と考え方
- Express と Prisma を組み合わせて DB のデータを API 経由で扱う実践的なパターン
- ローカル環境でも再現性高くフルスタック開発を始めるための初期セットアップの流れ

## 前提と準備物

### 想定読者と前提知識
- Web アプリ開発の基本（React のコンポーネント構造や Express のルーティングなど）を一通り触ったことがある
- Docker や Prisma、PostgreSQL を単体で試したことはあるが、複数スタックを組み合わせて動かすのは初挑戦
- CLI での作業や各種設定ファイルの編集に抵抗がない

本チュートリアルはコンテナの概念や REST API の基礎をゼロから解説するものではありません。まったくの未経験から学びたい場合は、先に各技術の入門チュートリアルで雰囲気を掴んでおくと安心です。

### 用意しておく環境
- Docker Desktop もしくは Docker Engine と Docker Compose v2
- Node.js (今回のリポジトリでは 18 系で動作確認済み)
- npm または pnpm（プロジェクトは npm を想定）

手元の環境で以下のコマンドを実行し、バージョンが表示されるか確認しておきましょう。

```bash
docker --version
docker compose version
node --version
npm --version
```

Docker のバックグラウンドサービスが起動していることと、`docker compose` コマンドが使えることを事前にチェックしておくと、後続の手順でのつまずきを減らせます。WSL2 やリモート環境を使っている場合は、ファイル共有やポートフォワードの設定が想定どおりに機能するかも合わせて確認しておくと安心です。

### リポジトリの準備
記事内で扱う構成は、このリポジトリ（`react×docker×playwright×guage×vitest×postgres×prisma`）をベースにしています。手元で再現する際はクローンしたディレクトリをルートとして進めてください。

## プロジェクト全体像

### ディレクトリ構造（本記事で触る範囲）
今回の手順で操作する主なファイルに絞り、実際のプロジェクト順に並べると次のようになります。全体のツリーは別途掲載予定のスクリーンショットで確認してください。

```text
.
├── .env
├── Dockercompose.yml
├── Dockerfile
├── package.json
├── prisma/
│   ├── schema.prisma
│   └── seed.js
└── src/
    ├── API/
    │   └── index.ts
    ├── App.tsx
    └── server/
        └── server.js
```

### コンテナ構成と役割
- `web` コンテナ: Vite の開発サーバーを 5173 番ポートで起動し、React でタスク一覧を描画します。ホスト側ディレクトリをボリューム共有してホットリロードを有効にしています。
- `api` コンテナ: Express サーバー（`src/server/server.js`）を起動し、Prisma で PostgreSQL に接続してタスク API (`/api/tasks`) を提供します。`DATABASE_URL` は Compose で `db` サービスを参照するよう指定しています。
- `db` コンテナ: PostgreSQL の公式イメージを利用し、タスクデータを永続化します。`db-data` ボリュームでデータディレクトリを保持し、再起動後も内容が残るようになっています。

Compose 設定では `api` が `db` のヘルスチェック完了を待ってから起動し、`web` は `api` に依存する順番を組んでいます。これにより、バックエンドや DB の準備が整う前にフロントが接続エラーを出す事態を防ぎます。

### 主なファイルの役割
- `.env`: Prisma や Express が参照する環境変数をまとめるファイル。`DATABASE_URL` などを記述し、Compose から渡す値と整合させます。
- `Dockercompose.yml`: `web`・`api`・`db` の 3 サービスと `db-data` ボリュームを定義する Compose ファイル。ポート、環境変数、ボリューム、依存関係をここで管理します。
- `Dockerfile`: Node.js ベースイメージを使い、`/code` ディレクトリにアプリを配置するベースイメージを定義。`web` と `api` の両コンテナが共通で利用します。
- `package.json`: 依存パッケージと npm スクリプトを管理。Docker ビルド時に最初にコピーされるので、ライブラリ追加はここを更新する形になります。
- `prisma/schema.prisma`: `Task` モデルのスキーマを定義し、`prisma migrate` で DB スキーマに反映させます。
- `prisma/seed.js`: 初期タスクデータを投入するためのスクリプト。ローカルで一覧をすぐ確認できるようにします。
- `src/API/index.ts`: フロントエンドから API を呼び出すラッパー。実行環境に応じてベース URL を切り替え、`getTasks`/`createTask` の 2 関数を提供します。
- `src/App.tsx`: `getTasks` を呼び出してタスク一覧を取得し、React コンポーネントで描画する画面の本体です。
- `src/server/server.js`: Express + Prisma で API を提供するサーバーサイドのエントリーポイント。JSON ミドルウェアと CORS 設定、`GET/POST /api/tasks` の実装を含みます。

この全体像を押さえておくと、どのファイルを編集するとどのコンテナに影響が出るのかをイメージしながら読み進められます。

## ステップ1: リポジトリ初期化とベース設定
まずはローカルで React + TypeScript の開発環境を用意し、Vite の開発サーバーが正しく動くことを確認します。プロジェクトを置きたいディレクトリで以下のコマンドを実行してください。

```bash
npm create vite@latest
```

対話式のプロンプトが表示されたら、次のように選択します。

1. プロジェクト名を入力（例: `react-docker-prisma`）
2. フレームワークに `React` を選ぶ
3. バリアントは `TypeScript`（`TypeScript + SWC` ではなくプレーンな TypeScript）を選ぶ

生成が完了したら、案内されたコマンドで依存関係をインストールし、開発サーバーを起動します。

```bash
cd react-docker-prisma
npm install
npm run dev
```

ブラウザで `http://localhost:5173` を開き、Vite の初期画面が表示されることを確認してください（本記事ではこの画面のスクリーンショットを掲載します）。ここまでができれば、React + TypeScript の土台が整いました。次のステップから Docker 化の作業に入っていきます。

## ステップ2: Docker 基盤づくり（web コンテナ）
ここからはローカルで動いている Vite アプリをコンテナ化し、Docker 上でも同じ画面が表示できるかを確かめます。まずは web コンテナのベースとなる `Dockerfile` をプロジェクト直下に用意しましょう。

```Dockerfile
FROM node:22.20.0
WORKDIR /code
COPY package.json /code/
RUN npm install
COPY . /code/
```

最小構成ですが、次のポイントを押さえています。
- `node:22.20.0` をベースにすることで、ホスト環境に依存せず同じ Node.js を使い回せる
- 作業ディレクトリを `/code` に固定して、以降のコマンドのルートを揃える
- 先に `package.json` をコピーして `npm install` を実行することで、依存関係のキャッシュを効かせる（その後にソースコード全体をコピー）

続いて `Dockercompose.yml` に `web` サービスを追加します。後続ステップで `api` や `db` を足しますが、まずはフロント単体の起動に集中します。

```yaml
services:
  web:
    build: .
    command: npm run dev -- --host --port 5173
    volumes:
      - .:/code
    ports:
      - "5173:5173"
```

- `build: .` で先ほどの `Dockerfile` を使ってイメージを組み立てます
- `command` に `--host` を付けているのは、コンテナ外（ホスト）からのアクセスを受け付けるためです
- `volumes: .:/code` でホストの作業ディレクトリと同期させ、React ファイルを編集するとコンテナ側でも即時反映されます
- `ports` でホストの 5173 番ポートを公開し、ブラウザからアクセスできるようにします

設定ができたら、web サービスだけを起動して挙動を確認します。

```bash
docker compose up -d web
```

初回はイメージのビルドが入るので少し時間がかかります。起動後にログを確認し、Vite が `5173` で待ち受けていることを確かめましょう。

```bash
docker compose logs -f web
```

ブラウザで `http://localhost:5173` を開くと、コンテナ上で動いている Vite の初期画面が表示されます。Step1 で確認したローカル実行と同じ見た目になれば、フロントエンドのコンテナ化は成功です。ここまでの時点ではバックエンドや DB はまだ用意していないので、そのまま `docker compose down` で一度停止して次のステップに進みましょう。

## ステップ3: PostgreSQL × Prisma 設定
続いてデータベースを用意し、Prisma 経由で扱えるように設定します。まずは必要なパッケージを追加しましょう。

```bash
npm install prisma @prisma/client --save-dev
```

Prisma CLI と Prisma Client をまとめて入れています。実務では `@prisma/client` を通常依存に入れることも多いですが、このチュートリアルではセットで導入します。

次に Prisma の初期設定を行います。PostgreSQL を使いたいので、`--datasource-provider` オプションで指定します。

```bash
npx prisma init --datasource-provider postgresql
```

このコマンドでプロジェクト直下に `prisma/` ディレクトリが作成され、`prisma/schema.prisma` と `.env` が生成されます。スキーマファイルには `env("DATABASE_URL")` を通じて接続情報を参照する記述が追加されているので、`.env` に正しい接続文字列を書き込む必要があります。

PostgreSQL の接続文字列は以下の形式です。

```
postgresql://USER:PASSWORD@HOST:PORT/DATABASE
```

Compose で立ち上げる DB コンテナと合わせるために、`.env` を次のように整えます。

```env
DATABASE_URL="postgresql://postgres:postgres@db:5432/react_develop"
```

- `USER` / `PASSWORD` / `DATABASE` は Compose の `db` サービスで設定する `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` と一致させます
- `HOST` は Compose 内でのサービス名（`db`）を指定することで、コンテナ間ネットワーク越しに接続できます
- `PORT` は PostgreSQL のデフォルト 5432 を使用します

`Dockercompose.yml` の `db` サービスは以下のように追記します。

```yaml
services:
  db:
    image: postgres
    platform: linux/amd64
    volumes:
      - db-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    environment:
      - POSTGRES_USER=postgres
      - POSTGRES_DB=react_develop
      - POSTGRES_PASSWORD=postgres
    healthcheck:
      test: "psql -U postgres"
      interval: 5s
      timeout: 5s
      retries: 5
```

公式イメージを使い、永続化用のボリュームとヘルスチェックを設定しています。ヘルスチェックが成功すると `service_healthy` になり、後続の `api` サービスはそれを待ってから起動できるようにします（次のステップで活用）。

つづいて `schema.prisma` にタスクテーブルのモデルを定義します。初期生成されたテンプレートを次の内容に差し替えましょう。

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Task {
  id          Int      @id @default(autoincrement())
  title       String
  description String?
  completed   Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

モデルを定義したら、実際のデータベースに反映します。

```bash
npx prisma db push
```

コマンドが成功すると Postgres に `Task` テーブルが作成されます。`prisma db push` はデフォルトで `prisma generate` も実行するため、`@prisma/client` のコードは `node_modules/.prisma/client` に最新状態で生成されます（`--skip-generate` を付けた場合は `npx prisma generate` を別途実行してください）。

最後に、DB コンテナが正しく起動し続けているか確認します。

```bash
docker compose up -d db
docker compose logs db
```

ログに `database system is ready to accept connections` のようなメッセージが出れば起動成功です。`docker compose up -d` で `web` を一緒に立ち上げても、React 側はこれまでと同じように初期画面を表示できるはずです。ここまでで Prisma から Postgres へ接続する土台が整いました。次のステップでは Express API を追加し、フロントエンドから DB のデータを取得できるようにしていきます。


## ステップ4: Express API 実装
Prisma でデータベースの準備が整ったので、React から扱えるように Express API を追加します。フロントと DB の橋渡し役として API サーバーをコンテナ化し、エンドポイント経由でタスクを取得できるようにします。

### Compose に `api` サービスを追加
`Dockercompose.yml` に API 用のサービスを追記します。`db` が起動してから立ち上がるよう `depends_on` も設定しておきます。

```yaml
services:
  api:
    build: .
    command: node src/server/server.js
    volumes:
      - .:/code
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
```

- `command` で Express サーバーのエントリーポイントを指定
- `DATABASE_URL` はステップ3で設定した文字列をそのまま流用し、Prisma が DB に接続できるようにする
- `PORT=3000` を渡してサーバーの待ち受けポートを固定（ホスト側へも 3000 番で公開）
- `depends_on` により DB のヘルスチェックが成功してから API が起動する

この段階で `web` サービスの `depends_on` に `api` を追加しておくと、フロントが API 起動前に 404 を返す状況を避けられます。

```yaml
web:
    build: .
    command: npm run dev -- --host --port 5173
    volumes:
      - .:/code
    ports:
      - "5173:5173"
    # ↓これ↓
    depends_on:
      - api
```

### `src/server/server.js` のベース
API サーバーでは Express と Prisma Client を組み合わせて DB とやり取りします。`src/server/server.js` は次のような構成にします。

```js
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
```

- `dotenv.config()` で `.env` を読み込み、`DATABASE_URL` や `PORT` を参照可能にしています
- `app.use(cors())` を有効にしておくと、別ポートで動くフロントエンドからのリクエストも許可できます
- `app.use(express.json())` を宣言しておくと、POST などで受け取った JSON のパースが自動化されます

### タスク取得エンドポイント
Prisma Client を使ってタスクを取得し、API から返す処理を実装します。
簡単にでもエラーハンドリングを簡単に入れておくと原因調査が楽になります。

```js
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await prisma.task.findMany();
    res.json(tasks);
  } catch (error) {
    console.error('Error fetching tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});
```

この段階で `npm run dev` を止め、`docker compose up -d api` を実行すれば API コンテナが起動します。
`docker compose logs -f api` で `Server is running on port 3000` が出ていれば準備完了です。
試しにbashで `curl http://localhost:3000/api/tasks` を叩くと、現時点では空配列 `[]` が返るはずです。
なお試す場合はdocker compose exec web bashでコンテナ内のwebサービスでbashを開いた後に
`curl http://localhost:3000/api/tasks`を叩いてください。

### シードデータを投入する
表示用のデータが欲しい場合は、`prisma/seed.js` を使って初期タスクを登録しておきます。ファイルの中身は次のようになっています（一部抜粋）。

```js
const task1 = await prisma.task.create({
  data: {
    title: 'Prismaで作成したタスク1',
    description: 'これはPrismaのシードスクリプトで作成されました',
  },
});
```

コンテナ上でスクリプトを実行するには、API サービスが起動した状態で次のコマンドを実行します。

```bash
docker compose exec api node prisma/seed.js
```

もしくは `package.json` の `db:seed` スクリプトを使っても構いません（`docker compose exec api npm run db:seed`）。シードが終わったら再度 `curl` やブラウザから `/api/tasks` を確認し、タスクが配列で返ってくることを確かめましょう。これでフロントエンドが利用できる API レイヤーが整いました。


## ステップ5: React フロントエンドから API を呼ぶ
API が整ったので、フロントエンドからタスク一覧を取得して描画します。ここでは API 呼び出し用のラッパーと、`App.tsx` の最低限の実装を確認します。

### API 呼び出しラッパーを用意する
`src/API/index.ts` では Fetch API を使って Express サーバーへアクセスします。Docker 上で動くときとローカル開発のときでベース URL が変わるため、`import.meta.env.PROD` を使って自動的に切り替えています。

```ts
const API_BASE_URL = import.meta.env.PROD
  ? 'http://api:3000'
  : 'http://localhost:3000';
```

- Compose で動かすときはコンテナ名 `api` 経由でアクセス
- ローカル開発では `localhost:3000` にアクセス
- `getTasks` と `createTask` の 2 関数を公開し、エラー時は例外を投げて呼び出し元で処理できるようにしています

### App.tsx でデータ取得と描画
`src/App.tsx` では `getTasks` を読み込み、マウント時にタスク一覧を取得してステートに格納します。ローディングやエラー表示も最小限に入れてあります。

```tsx
useEffect(() => {
  const fetchTasks = async () => {
    try {
      const fetchedTasks = await getTasks();
      setTasks(fetchedTasks);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  };
  fetchTasks();
}, []);
```

UI は取得した配列をループしてタイトルと説明を表示するだけのシンプルな構成です。余白の調整は `App.tsx` 内でインラインスタイルを指定しており、別途 CSS ファイルを編集する必要はありません。

ここまで反映したら、`docker compose up -d api db` でバックエンドを起動した状態のまま `docker compose up -d web` を実行し、ブラウザで `http://localhost:5173` を確認してみてください。シード済みのタスクが画面に表示されれば、フロントエンドと API の連携は完了です。


## ステップ6: Docker Compose で一気に起動
ここまで作成した `web`・`api`・`db` をまとめて立ち上げ、フロント画面からタスクが取得できることを最終確認します。

### 3 コンテナを起動する
まずはコンテナを一括で起動します。バックグラウンド実行にしておくと、別ターミナルでログを確認したり開発を続けたりしやすくなります。

```bash
docker compose up -d
```

初回はイメージのビルドが走るため少し時間がかかります。起動後は `docker compose ps` で各サービスの状態を確認し、`Up` になっていることをチェックしましょう。念のため `api` と `db` のログも覗いておくと安心です。

```bash
docker compose logs api
docker compose logs db
```

`api` のログに `Server is running on port 3000`、`db` のログに `database system is ready to accept connections` が出ていれば準備完了です。

### ブラウザで動作を確認する
ブラウザで `http://localhost:5173` を開き、Prisma のシードで投入したタスクが一覧表示されることを確認します。ページが表示された瞬間に `GET /api/tasks` が呼ばれ、API 経由で取得したデータが描画される流れになります。

（ここに完成時の GIF を挿入）

もしデータが表示されない場合は、以下をチェックしてみてください。
- `docker compose logs api` でエラーが出ていないか（`DATABASE_URL` の設定漏れなど）
- `docker compose logs db` で DB が起動完了しているか
- フロントのネットワークタブで `http://localhost:3000/api/tasks` が成功しているか

問題なく表示できたら、最後に `docker compose down` でコンテナを停止しておきます。これで Docker Compose を使った React × Express × Prisma × PostgreSQL のフルスタック環境構築は完了です。
