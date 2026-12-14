# Anti Pig

<p align="center">
  <img src="logo.svg" alt="Anti Pig のロゴ">
</p>

Anti Pigは、ユーザー主権を大切にした、シンプルな家計簿Webアプリです。  
以前使っていた家計簿アプリはバックアップがプレミアムプラン限定で、ある時すべてのデータが消えさりました。  
この経験から、ユーザーが完全に制御可能で、いつでもバックアップ可能なAnti Pigが制作されました。

## 主な機能

- 支出・収入の登録・編集・削除
- 入力金額の8%・10%税込計算（小数点以下切り捨て）
- 当日の日付の自動入力と、登録後の日付の保持
- 月別の収支と明細の表示
- カテゴリー別の金額と構成比の円グラフ
- カテゴリーごとの直近12か月の推移の棒グラフと、月ごとの明細

円グラフと棒グラフは外部ライブラリを使わず、HTML/CSSとJavaScriptで描画しています。

## 使用技術

- Python 3
- Flask 3.1.3
- SQLite
- HTML / CSS / JavaScript
- Gunicorn

## セットアップ

### macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
```

### Windows PowerShell

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
```

## 起動方法

プロジェクト直下で開発サーバーを起動します。

```bash
python3 app.py
```

Windowsでは、環境に応じて`python3`を`py`または`python`に読み替えてください。

起動後、ブラウザで http://127.0.0.1:5000 を開きます。初回起動時に`antipig.db`が自動作成されます。

## 使い方

### 入力画面（`/`）

1. 「支出」または「収入」を選択する
2. 日付、メモ、金額を入力する
3. カテゴリーを選択する
4. 「登録」を押す

登録後も、入力した日付は保持されます。`/`を開き直すと当日の日付に戻ります。

| 支出カテゴリー | 収入カテゴリー |
| --- | --- |
| 食費、日用品、衣服、交際費、嗜好品、ガソリン代、ガジェット、公共、美容、医療費、交通費、車 | 給与、仕送り、臨時収入、その他 |

カテゴリー名とグラフの色は、`static/script.js`の`categories`で設定します。

### カレンダー画面（`/calendar`）

月を指定して、支出・収入の合計、収支、明細を確認します。「支出」「収入」タブで明細を絞り込めます。明細を選択すると編集画面へ移動し、内容の更新や削除ができます。

### グラフ画面（`/graph`）

1. 月を指定し、「支出」または「収入」を選択する
2. 円グラフの凡例でカテゴリーを選択すると、直近12か月の推移と、指定した月の明細が表示される
3. 棒グラフの月を選択すると、その月の明細に切り替わる

グラフの色はカテゴリーごとに固定されています。

## URL一覧

| URL | メソッド | 内容 |
| --- | --- | --- |
| `/` | `GET` | 入力画面を表示 |
| `/` | `POST` | 支出または収入を登録 |
| `/calendar` | `GET` | 月別の収支と明細を表示 |
| `/graph` | `GET` | 月別のグラフを表示 |
| `/transactions/<取引ID>/edit` | `GET` | 編集画面を表示 |
| `/transactions/<取引ID>/edit` | `POST` | 登録済みデータを更新 |
| `/transactions/<取引ID>/delete` | `POST` | 登録済みデータを削除 |
| `/api/category-trend` | `GET` | カテゴリーの直近12か月の集計をJSONで返す |
| `/api/category-records` | `GET` | 指定月・カテゴリーの明細をJSONで返す |

`/calendar`と`/graph`の対象月は、`?month=2026-08`の形式で指定できます。

2つのAPIは、次のパラメータを受け取ります。

| パラメータ | 内容 | 例 |
| --- | --- | --- |
| `month` | 対象月（推移APIでは基準月） | `2026-08` |
| `category` | カテゴリー | `食費` |
| `is_income` | 支出は`0`、収入は`1` | `0` |

- `/api/category-trend`は`category`、`months`、`amounts`を返します。`months`と`amounts`は同じ位置同士が対応します。
- `/api/category-records`は`records`を返します。各明細は`[取引ID, 金額, カテゴリー, 日付, メモ, 収支区分]`の配列で、日付の新しい順です。該当がなければ空配列です。

## ディレクトリ構成

```text
antipig_py/
├── app.py                     # Flaskアプリの作成とルーティング
├── backup.sh                  # SQLiteデータベースのバックアップ
├── db_handle.py               # SQLiteへの登録、取得、集計処理
├── requirements.txt           # Python依存パッケージ
├── static/
│   ├── script.js              # 入力補助、タブ切り替え、グラフ・明細描画
│   └── style.css              # 共通・レスポンシブスタイル
└── templates/
    ├── index.html             # 入力画面
    ├── _transaction_form.html # 入力・編集共通フォーム
    ├── calendar.html          # 月別明細画面
    ├── edit.html              # 編集・削除画面
    └── graph.html             # カテゴリー別グラフ画面
```

## データベース

データはSQLiteの`transactions`テーブルへ保存されます。

| カラム | 型 | 制約 | 内容 |
| --- | --- | --- | --- |
| `id` | `INTEGER` | 主キー・自動採番 | レコードID |
| `amount` | `INTEGER` | `NOT NULL` | 金額 |
| `category` | `TEXT` | `NOT NULL` | カテゴリー |
| `date` | `TEXT` | `NOT NULL` | 日付 |
| `memo` | `TEXT` | `NOT NULL` | メモ |
| `is_income` | `INTEGER` | `NOT NULL` | 支出は`0`、収入は`1` |

## バックアップ

`sqlite3`コマンドが必要です。プロジェクト直下で次を実行します。

```bash
./backup.sh
```

`backups/YYYY-MM-DD_HHMMSS.db`に、実行時点のデータベースが保存されます。バックアップ先ディレクトリの権限は`700`、ファイルの権限は`600`です。

`antipig.db`と`backups/`は`.gitignore`の対象のため、GitHubへはアップロードされません。

## 現在の制約

- ユーザー登録やログイン機能はありません。
- 入力値に対するサーバー側の詳細なバリデーションや独自のエラー表示は未実装です。
- SQLiteファイルはアプリを実行したカレントディレクトリに作成されます。
- `app.py`は`debug=True`で起動するため、開発用途を想定しています。公開環境ではそのまま使用しないでください。
