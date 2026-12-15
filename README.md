# Anti Pig

<p align="center">
  <img src="logo.svg" alt="Anti Pig のロゴ">
</p>

Anti Pigは、ユーザー主権を重視した、シンプルな家計簿Webアプリです。  
バックアップがプレミアムプラン限定の家計簿を使用していた際、すべてのデータが消えた経験から制作が始まりました。  
Anti Pigはユーザーが完全に制御可能で、いつでもバックアップ可能です。

## 主な機能

- 支出・収入の登録・編集・削除
- 月別の収支と明細の表示
- カテゴリー別の金額と構成比の円グラフ
- カテゴリーごとの直近12か月の推移の棒グラフと、月ごとの明細

## 使用技術

Python 3 / Flask / SQLite / HTML / CSS / JavaScript

## セットアップ

macOS / Linux：

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
```

Windows PowerShell：

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
py -m pip install -r requirements.txt
```

## 起動方法

プロジェクト直下で実行します（Windowsでは`python3`を`py`に読み替えてください）。

```bash
python3 app.py
```

ブラウザで http://127.0.0.1:5000 を開きます。データベース`antipig.db`は、初回起動時にアプリと同じフォルダへ自動で作成されます。起動するフォルダが変わっても、同じファイルを使います。

### データベースの保存先を変更する

環境変数`ANTIPIG_DB_PATH`に絶対パスを指定すると、保存先を変更できます。

```bash
ANTIPIG_DB_PATH=/path/to/antipig.db python3 app.py
```

`backup.sh`も同じ環境変数を参照します。アプリとバックアップには、同じ値を指定してください。

## 使い方

| 画面 | できること |
| --- | --- |
| 入力 | 支出・収入を登録する |
| カレンダー | 月の収支と明細を確認し、明細を選んで編集・削除する |
| グラフ | 円グラフの凡例でカテゴリーを選ぶと、月別推移と明細を表示する。棒グラフの月を選ぶと明細が切り替わる |

## バックアップ

`sqlite3`コマンドが必要です。

```bash
./backup.sh
```

保存先を変更している場合は、`ANTIPIG_DB_PATH`を指定して実行します。

```bash
ANTIPIG_DB_PATH=/path/to/antipig.db ./backup.sh
```

`backups/`に日時付きのファイルが作成されます。PCの故障に備えて、別のドライブや外部ストレージにもコピーしてください。

## 注意事項

- ログイン機能はありません。
- 開発用の設定（`debug=True`）で起動するため、インターネットには公開しないでください。
