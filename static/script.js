const amountInput = document.querySelector("#amount");
const addTaxButtons = document.querySelectorAll(".add-tax");
const dateInput = document.querySelector("#date");
const categoryList = document.querySelector("#category-list");
const typeInputs = document.querySelectorAll('input[name="is_income"]');
const calendarTypeInputs = document.querySelectorAll('input[name="or_income"]');
const dateHeaders = document.querySelectorAll(".score-date");
const graphTypeInputs = document.querySelectorAll('input[name="graph_type"]');

// カレンダー月 自動入力
if (dateInput && !dateInput.value) {
    const today = new Date();
    const timezoneOffset = today.getTimezoneOffset() * 60 * 1000;
    const localDate = new Date(today.getTime() - timezoneOffset);

    dateInput.value = localDate.toISOString().split("T")[0];
}

document.querySelectorAll("[data-date-step]").forEach((button) => {
    button.addEventListener("click", () => {
        if (!dateInput || !dateInput.value) {
            return;
        }

        const step = Number(button.dataset.dateStep);

        if (step < 0) {
            dateInput.stepDown();
        } else {
            dateInput.stepUp();
        }
    });
});

document.querySelectorAll("[data-month-step]").forEach((button) => {
    button.addEventListener("click", () => {
        const form = button.closest("form");
        const monthInput = form.querySelector('input[type="month"]');

        if (!monthInput || !monthInput.value) {
            return;
        }

        const step = Number(button.dataset.monthStep);

        if (step < 0) {
            monthInput.stepDown();
        } else {
            monthInput.stepUp();
        }

        form.requestSubmit();
    });
});

// 税込みボタン
addTaxButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const amount = Number(amountInput.value);
        const taxRate = Number(button.dataset.taxRate);

        if (!Number.isFinite(amount) || amount <= 0) {
            amountInput.focus();
            return;
        }

        amountInput.value = Math.floor(amount * taxRate);
    });
});

// カテゴリー入れ替えボタン
// カテゴリー名とグラフの色（0: 支出、1: 収入）
const categories = {
    0: [
        { name: "食費", color: "#6085ff" },
        { name: "日用品", color: "#ff7d7d" },
        { name: "衣服", color: "#d6a85f" },
        { name: "交際費", color: "#75a88c" },
        { name: "嗜好品", color: "#a27db8" },
        { name: "ガソリン代", color: "#c98465" },
        { name: "ガジェット", color: "#6fa6b8" },
        { name: "公共", color: "#b5a55f" },
        { name: "美容", color: "#b86f85" },
        { name: "医療費", color: "#809d62" },
        { name: "交通費", color: "#d97fb0" },
        { name: "車", color: "#5fb0a0" },
    ],
    1: [
        { name: "給与", color: "#6085ff" },
        { name: "仕送り", color: "#ff7d7d" },
        { name: "臨時収入", color: "#d6a85f" },
        { name: "その他", color: "#75a88c" },
    ],
};

function changeCategories() {
    const checkedInput = document.querySelector('input[name="is_income"]:checked');

    if (!checkedInput || !categoryList) {
        return;
    }

    const type = checkedInput.value;
    const selectedCategory = categoryList.dataset.selectedCategory || "";

    categoryList.innerHTML = categories[type]
        .map(({ name }) => {
            const checked = name === selectedCategory ? "checked" : "";

            return `
                <label class="category-button">
                    <input
                        type="radio"
                        name="category"
                        value="${name}"
                        ${checked}
                        required
                    >
                    <span>${name}</span>
                </label>
            `;
        }).join("");
        
    categoryList.dataset.selectedCategory = "";
}

// 支出・収入切り替え時のイベント登録
typeInputs.forEach((input) => {
    input.addEventListener("change", changeCategories);
});


// カレンダー収支タブ切り替え

function changeCalendarRecords() {
    const checkedInput = document.querySelector('input[name="or_income"]:checked');

    if (!checkedInput) {
        return;
    }

    const type = checkedInput.value;
    const rows = document.querySelectorAll(".score-row");

    rows.forEach((row) => {
        row.hidden = row.dataset.isIncome !== type;
    });
    
    // カレンダーの日付非表示
    dateHeaders.forEach((header) => {
        let element = header.nextElementSibling;
        let hasVisibleRow = false;

        while(element && !element.classList.contains("score-date")) {
            if (element.classList.contains("score-row") && !element.hidden) {
                hasVisibleRow = true;
            }
            element = element.nextElementSibling;
            }
        header.hidden = !hasVisibleRow;
        
    })

}

calendarTypeInputs.forEach((input) => {
    input.addEventListener("change", changeCalendarRecords);
});

// 円グラフ描画

// カテゴリークリック時の処理
async function showCategoryTrend(panel, category, color) {
    // 選択されている月を取得
    const page = document.querySelector(".record");
    const month = page.dataset.selectedMonth;

    const isIncome = panel.dataset.isIncome;
    const trendPanel = panel.querySelector(".trend-panel");
    const showTotal = category === null;
    const loading = panel.querySelector(".trend-loading");
    const error = panel.querySelector(".trend-error");

    trendPanel.hidden = false;
    loading.hidden = false;
    error.hidden = true;
    panel.querySelector(".bar-chart-scroll").hidden = true;
    panel.querySelector(".category-records").hidden = true;

    // APIに渡すURLパラメータを作成
    const params = new URLSearchParams({
        month: month,
        category: category,
        is_income: isIncome,
    });

    if (showTotal) {
        params.delete("category");
        params.set("scope", "total");
    }

    try {
        // FlaskのAPIへデータを要求
        const response = await fetch(`/api/category-trend?${params}`);

        if (!response.ok) {
            throw new Error("データ取得に失敗しました");
        }

        const data = await response.json();

        if (showTotal) {
            drawPieChart(panel, data.category_totals, data.months);
        }

        // 棒グラフ描画
        drawBarChart(panel, data, color);
        panel.querySelector(".bar-chart-scroll").hidden = false;
        panel.querySelector(".category-records").hidden = false;

        // 選択されている月の明細を表示
        loadCategoryRecords(panel, category, month, data.label);

    } catch (fetchError) {
        console.error(fetchError);
        error.hidden = false;
    } finally {
        loading.hidden = true;
    }

}

// 1パネルの円グラフを作る
function drawPieChart(panel, records, months = null) {
    const chart = panel.querySelector(".pie-chart");
    const legend = panel.querySelector(".pie-legend");
    const container = panel.querySelector(".pie-chart-container");
    const emptyMessage = panel.querySelector(".pie-empty");
    const type = panel.dataset.isIncome === "1" ? "収入" : "支出";
    const selectedMonth = document.querySelector(".record").dataset.selectedMonth;
    const period = months ? `${months[0]}〜${months[months.length - 1]}` : selectedMonth;
    const total = records.reduce((sum, record) => sum + record[1], 0);

    panel.querySelector(".pie-title").textContent = `${period}のカテゴリー別${type}`;
    container.hidden = total === 0;
    emptyMessage.hidden = total !== 0;
    emptyMessage.textContent = `この期間の${type}記録はありません`;
    legend.replaceChildren();
    chart.style.background = "";

    if (total === 0) {
        return;
    }

    let currentPercent = 0;
    const gradientParts = [];

    records.forEach((record) => {
        const category = record[0];
        const amount = record[1];

        const percent = amount / total * 100;
        const nextPercent = currentPercent + percent; // 円グラフの区切り
        const categoryData = categories[panel.dataset.isIncome].find((item) => item.name === category);
        const color = categoryData ? categoryData.color : "#888888"; // 一覧にない名前は灰色

        gradientParts.push(
            `${color} ${currentPercent}% ${nextPercent}%`
        );

        const item = document.createElement("li");
        item.className = "pie-legend-row";

        const colorElement = document.createElement("span");
        colorElement.className = "pie-legend-color";
        colorElement.style.backgroundColor = color;

        const categoryElement = document.createElement("span");
        categoryElement.className = "pie-legend-category";
        categoryElement.textContent = category;

        const amountElement = document.createElement("span");
        amountElement.className = "pie-legend-amount";
        amountElement.textContent = 
            `${amount.toLocaleString()}円 (${percent.toFixed(1)}%)`;

        item.append(colorElement, categoryElement, amountElement);

        // クリック
        item.addEventListener("click", () => {
            showCategoryTrend(panel, category, color);
        });

        legend.appendChild(item);
        currentPercent = nextPercent;
           
    });

    chart.style.background = `conic-gradient(${gradientParts.join(",")})`;

}

// 円グラフを統合し描画
function drawPieCharts() {
    document.querySelectorAll(".graph-panel").forEach((panel) => {
        const records = JSON.parse(panel.querySelector(".pie-data").textContent);
        drawPieChart(panel, records);
    });
}

// 棒グラフ描画
function drawBarChart(panel, data, color) {
    const chart = panel.querySelector(".bar-chart");
    const title = panel.querySelector(".trend-title");
    const scrollArea = panel.querySelector(".bar-chart-scroll");
    const maxAmount = Math.max(...data.amounts, 0);
    const selectedMonth = document.querySelector(".record").dataset.selectedMonth;

    title.textContent = `${data.label}の月別推移`;
    chart.replaceChildren(); // 前に表示したグラフの削除
    data.months.forEach((month, index) => {
        const amount = data.amounts[index];
        const height = maxAmount === 0 ? 0 : amount / maxAmount * 100;
    
        const column = document.createElement("button");
        column.type = "button";
        column.className = "bar-column";
        column.setAttribute("aria-label", `${month}の${data.lable}の明細を表示`);
        column.setAttribute("aria-pressed", String(month === selectedMonth));
        column.addEventListener("click", () => {
            chart.querySelectorAll(".bar-column").forEach((button) => {
                button.setAttribute("aria-pressed", String(button === column));
            });
            const category = data.category === "" ? null : data.category;
            loadCategoryRecords(panel, category, month, data.label);
        });

        // 金額表示
        const amountElement = document.createElement("span");
        amountElement.className = "bar-amount";
        amountElement.textContent = `${amount.toLocaleString()}円`;
        
        // 棒
        const bar = document.createElement("div");
        bar.className = "bar";
        bar.style.height = `${height}%`;
        bar.style.backgroundColor = color;

        // 月表示
        const monthElement = document.createElement("span");
        monthElement.className = "bar-month";
        monthElement.textContent = `${month.slice(5, 7)}月`;

        // 1カ月分を組み立てる
        column.append(
            amountElement,
            bar,
            monthElement,
        );

        // グラフへ追加
        chart.appendChild(column);        
    });

    requestAnimationFrame(() => {
        scrollArea.scrollLeft = scrollArea.scrollWidth;
    })

}

// 指定した月の明細を取得して表示
async function loadCategoryRecords(panel, category, month, label) {
    const loading = panel.querySelector(".category-records-loading");
    const error = panel.querySelector(".category-records-error");
    const list = panel.querySelector(".category-records-list");
    const emptyMessage = panel.querySelector(".category-records-empty");

    panel.querySelector(".category-records-title").textContent = `${label}の明細（${month}）`;
    list.hidden = true;
    emptyMessage.hidden = true;
    error.hidden = true;
    loading.hidden = false;

    const params = new URLSearchParams({
        month: month,
        category: category,
        is_income: panel.dataset.isIncome,
    });

    if (category === null) {
        params.delete("category");
        params.set("scope", "total");
    }

    try {
        const response = await fetch(`/api/category-records?${params}`);

        if (!response.ok) {
            throw new Error("明細の取得に失敗しました");
        }

        const data = await response.json();

        drawCategoryRecords(panel, data.records);
    } catch (fetchError) {
        console.error(fetchError);
        error.hidden = false;
    } finally {
        loading.hidden = true;
    }
}

// カテゴリー別月別データ表示
function drawCategoryRecords(panel, records) {
    const list = panel.querySelector(".category-records-list");
    const emptyMessage = panel.querySelector(".category-records-empty")

    list.replaceChildren();

    if (records.length === 0) {
        list.hidden = true;
        emptyMessage.hidden = false;
        return;
    }

    list.hidden = false;
    emptyMessage.hidden = true;

    let previousDate = "";

    records.forEach((record) => {
        const transactionDate = record[3];

        // 前の明細と日付が違う場合に日付行を追加
        if (transactionDate !== previousDate) {
            list.appendChild(createDateRow(transactionDate));
            previousDate = transactionDate;
        }

        list.appendChild(createRecordRow(record));
    });
}

// 日付行を作る関数
function createDateRow(date) {
    const dateRow = document.createElement("li");

    dateRow.className = "score-date";
    dateRow.textContent = date;

    return dateRow;
}

// 明細行を作る関数
function createRecordRow(record) {
    const transactionId = record[0];
    const amount = record[1];
    const category = record[2];
    const memo = record[4];

    const row = document.createElement("li");
    row.className = "score-row";

    const link = document.createElement("a");
    link.className = "score-row-link";
    link.href = `/transactions/${transactionId}/edit`;

    const categoryElement = document.createElement("p");
    categoryElement.className = "score-category";
    categoryElement.textContent = category;

    const memoElement = document.createElement("p");
    memoElement.className = "score-memo";
    memoElement.textContent = memo;

    const amountElement = document.createElement("p");
    amountElement.className = "score-amount";
    amountElement.textContent = `${amount.toLocaleString()}円`;

    link.append(
        categoryElement,
        memoElement,
        amountElement,
    );

    row.appendChild(link);
    return row;
}


function changeGraph() {
    const checkedInput = document.querySelector('input[name="graph_type"]:checked');

    if (!checkedInput) {
        return;
    }

    const selectType = checkedInput.value;
    const panel = document.querySelectorAll(".graph-panel");

    panel.forEach((panel) => {
        const panelType = panel.dataset.isIncome;
        panel.hidden = panelType !== selectType;
    });
}



// 初期表示
// 入力：カテゴリータブ
if (typeInputs.length > 0) {
    changeCategories();
}

// カレンダータブ
if (calendarTypeInputs.length > 0) {
    changeCalendarRecords();
}

// グラフ
graphTypeInputs.forEach((input) => {
    input.addEventListener("change", changeGraph);
});

if (graphTypeInputs.length > 0) {
    drawPieCharts();
    changeGraph();
}

document.querySelectorAll("[data-total-trend]").forEach(button => {
    button.addEventListener("click", () => {
        const isIncome = button.dataset.totalTrend;
        const tab = document.querySelector(`input[name="graph_type"][value="${isIncome}"]`);

        const panel = document.querySelector(`.graph-panel[data-is-income="${isIncome}"]`);
        tab.checked = true;
        changeGraph();

        const color = isIncome === "1" ? "var(--income)" : "var(--expense)";
        showCategoryTrend(panel, null, color);
    });
});
