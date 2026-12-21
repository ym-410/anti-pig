import sqlite3
import os
from flask import redirect, request # 本体作成 / html読み込み

file_path = os.path.abspath(__file__)
dir_path = os.path.dirname(file_path)
DATABASE = os.environ.get(
    "ANTIPIG_DB_PATH",
    os.path.join(dir_path, "antipig.db")
)


# テーブル作成
def create_table(): 
    connection = sqlite3.connect(DATABASE)

    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS transactions(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amount INTEGER NOT NULL,
            category TEXT NOT NULL,
            date TEXT NOT NULL,
            memo TEXT NOT NULL,
            is_income INTEGER NOT NULL
        )            
        """
    )

    connection.close()

# 追加
def add_transaction():
    amount_text = request.form["amount"]
    category = request.form["category"]
    is_income = request.form["is_income"]
    date = request.form["date"]
    memo = request.form["memo"]
    amount = int(amount_text)

    connection = sqlite3.connect(DATABASE)

    connection.execute(
        """
        INSERT INTO transactions (amount, category, date, memo, is_income)
        VALUES (?, ?, ?, ?, ?)
        """,
        (amount, category, date, memo, is_income),
    )

    connection.commit()
    connection.close()

    return redirect(f"/?date={date}")

# 一件取得
def get_transaction(transaction_id):
    connection = sqlite3.connect(DATABASE)
    transaction = connection.execute(
        """
        SELECT id, amount, category, date, memo, is_income
        FROM transactions
        WHERE id = ?
        """, (transaction_id,),
    ).fetchone()

    connection.close()

    return transaction

# 全件取得
def get_transactions():
    connection = sqlite3.connect(DATABASE)
    transactions = connection.execute(
        """
        SELECT id, amount, category, date, memo, is_income
        FROM transactions
        ORDER BY id DESC
        """
    ).fetchall()

    connection.close()

    return transactions

# 更新
def update_transaction(
        transaction_id,
        amount,
        category,
        transaction_date,
        memo,
        is_income,
    ):

    connection = sqlite3.connect(DATABASE)

    cursor = connection.execute(
        """
        UPDATE transactions
        SET amount = ?,
            category = ?,
            date = ?,
            memo = ?,
            is_income = ?
        WHERE id = ?
        """,
        (
            amount,
            category,
            transaction_date,
            memo,
            is_income,
            transaction_id,
        ),
    )

    connection.commit()
    updated = cursor.rowcount
    connection.close()

    return updated

# 削除
def delete_transaction(transaction_id):
    connection = sqlite3.connect(DATABASE)

    cursor = connection.execute(
        """
        DELETE FROM transactions
        WHERE id = ?
        """,
        (transaction_id,),
    )

    connection.commit()
    deleted = cursor.rowcount
    connection.close()

    return deleted

# 月のデータ取得
def get_month_record(month):
    connection = sqlite3.connect(DATABASE)
    month_record = connection.execute(
        """
        SELECT id, amount, category, date, memo, is_income
        FROM transactions
        WHERE substr(date, 1, 7) = ?
        ORDER BY date DESC, id DESC
        """,
        (month,),
    ).fetchall()

    connection.close()

    return month_record

# 月の合計取得
def month_total(month):
    connection = sqlite3.connect(DATABASE)

    month_total = connection.execute(
        """
        SELECT SUM(amount)
        FROM transactions
        WHERE substr(date, 1, 7) = ?
        """,
        (month,),
    ).fetchone()

    connection.close()

    return month_total[0] or 0

# 月の収入合計
def month_income(month):
    connection = sqlite3.connect(DATABASE)

    month_income = connection.execute(
        """ 
        SELECT SUM(amount)
        FROM transactions
        WHERE substr(date, 1, 7) = ? AND is_income = 1
        """,
        (month,),
    ).fetchone()

    connection.close()

    return month_income[0] or 0

# 月の支出合計
def month_expense(month):
    connection = sqlite3.connect(DATABASE)

    month_expense = connection.execute(
        """
        SELECT SUM(amount)
            FROM transactions
            WHERE substr(date, 1, 7) = ? and is_income = 0
        """,
        (month,),
    ).fetchone()

    connection.close()

    return month_expense[0] or 0

# 月別カテゴリー合計
def category_month_total(category, is_income, start_month, end_month):
    connection = sqlite3.connect(DATABASE)

    record = connection.execute(
        """
        SELECT substr(date, 1, 7) AS month, SUM(amount) AS total
        FROM transactions
        WHERE category = ?
            AND is_income = ?
            AND substr(date, 1, 7) BETWEEN ? AND ?
            GROUP BY substr(date, 1, 7)
            ORDER BY month
            """, (category, is_income, start_month, end_month),
    ).fetchall()

    connection.close()
    return record

# 合計取得
def get_total():
    connection = sqlite3.connect(DATABASE)

    result = connection.execute(
        "SELECT SUM(amount) FROM transactions"
    ).fetchone()

    connection.close()

    return result[0] or 0

# グラフ
## カテゴリー別収支
def get_category_totals(month, is_income, end_month=None):
    if end_month is None:
        end_month = month

    connection = sqlite3.connect(DATABASE)

    records = connection.execute(
        """
        SELECT category, SUM(amount) AS total
        FROM transactions
        WHERE substr(date, 1, 7) BETWEEN ? AND ?
            AND is_income = ?
        GROUP BY category
        ORDER BY total DESC
        """,
        (month, end_month, is_income),
    ).fetchall()

    connection.close()
    return records

# 月別かつカテゴリー別データ取得
def get_category_month_records(month, category, is_income):
    connection = sqlite3.connect(DATABASE)
    category_month_record = connection.execute(
        """
        SELECT id, amount, category, date, memo, is_income
        FROM transactions
        WHERE substr(date, 1, 7) = ?
            AND is_income = ?
            AND category = ?
        ORDER BY date DESC, id DESC
        """,
        (month, is_income, category),
    ).fetchall()

    connection.close()

    return category_month_record

# 年間収支情報取得
def get_year_total(is_income, start_month, end_month):
    connection = sqlite3.connect(DATABASE)

    records = connection.execute(
        """
        SELECT substr(date, 1, 7) AS month, SUM(amount) AS total
        FROM transactions
        WHERE is_income = ?
            AND substr(date, 1, 7) BETWEEN ? AND ?
            GROUP BY substr(date, 1, 7)
            ORDER BY month
            """, (is_income, start_month, end_month),
    ).fetchall()

    connection.close()
    return records

def get_total_month_records(month, is_income):
    connection = sqlite3.connect(DATABASE)
    total_month_record = connection.execute(
        """
        SELECT id, amount, category, date, memo, is_income
        FROM transactions
        WHERE substr(date, 1, 7) = ?
            AND is_income = ?
        ORDER BY date DESC, id DESC
        """,
        (month, is_income),
    ).fetchall()

    connection.close()

    return total_month_record
