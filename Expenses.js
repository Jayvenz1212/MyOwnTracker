
const STORAGE_KEY = "jayTracksDailyHistory";

let history = {};

try {
    history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
} catch {
    history = {};
}

let selectedDate = getToday();
let historySearchDate = "";

// GET TODAY
function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// FORMAT PESO
function formatMoney(amount) {
    return Number(amount || 0).toLocaleString("en-PH", {
        style: "currency",
        currency: "PHP"
    });
}

// CREATE DAILY RECORD
function createDayRecord(date) {
    if (!history[date]) {
        history[date] = {
            budget: 0,
            expenses: [],
            savings: []
        };
    }

    history[date].budget = Number(history[date].budget) || 0;
    history[date].expenses ||= [];
    history[date].savings ||= [];

    return history[date];
}

// GET SELECTED RECORD
function getSelectedRecord() {
    return history[selectedDate] || {
        budget: 0,
        expenses: [],
        savings: []
    };
}

// SAVE HISTORY
function saveHistory() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}

// TOTAL EXPENSES
function getExpenseTotal(record) {
    return record.expenses.reduce(
        (total, item) => total + Number(item.amount), 0
    );
}

// TOTAL SAVINGS
function getSavingsTotal(record) {
    return record.savings.reduce(
        (total, item) => total + Number(item.amount), 0
    );
}

// REMAINING BALANCE
function getRemaining(record) {
    return record.budget -
        getExpenseTotal(record) -
        getSavingsTotal(record);
}

// DATE PICKER
const datePicker = document.getElementById("selectedDate");

datePicker.value = selectedDate;
datePicker.max = getToday();

datePicker.addEventListener("change", function () {
    if (!this.value) return;

    selectedDate = this.value;
    updateDisplay();
});

// DISPLAY SELECTED DATE
function displaySelectedDate() {
    const date = new Date(selectedDate + "T00:00:00");

    document.getElementById("currentDate").textContent =
        date.toLocaleDateString("en-PH", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}

// SAVE ALLOWANCE
document.getElementById("dailyBudgetForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const amount = Number(
        document.getElementById("dailyBudgetInput").value
    );

    if (!Number.isFinite(amount) || amount < 0) {
        alert("Please enter a valid allowance.");
        return;
    }

    createDayRecord(selectedDate).budget = amount;

    saveHistory();
    this.reset();
    updateDisplay();

    alert("Allowance saved successfully!");
});

// ADD EXPENSE
document.getElementById("expenseForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const record = createDayRecord(selectedDate);

    if (record.budget <= 0) {
        alert("Please enter your allowance first.");
        return;
    }

    const name = document.getElementById("expenseName").value.trim();
    const category = document.getElementById("expenseCategory").value;
    const amount = Number(document.getElementById("expenseAmount").value);

    if (!name || !category || !Number.isFinite(amount) || amount <= 0) {
        alert("Please enter valid expense details.");
        return;
    }

    record.expenses.push({
        id: Date.now(),
        name,
        category,
        amount
    });

    saveHistory();
    this.reset();
    updateDisplay();
});

// ADD SAVINGS
document.getElementById("savingsForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const record = createDayRecord(selectedDate);
    const amount = Number(document.getElementById("savingsAmount").value);

    if (record.budget <= 0) {
        alert("Please enter your allowance first.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid savings amount.");
        return;
    }

    if (amount > getRemaining(record)) {
        alert("Savings cannot exceed your remaining balance.");
        return;
    }

    record.savings.push({
        id: Date.now(),
        amount
    });

    saveHistory();
    this.reset();
    updateDisplay();
});

// DELETE ONE EXPENSE
function deleteExpense(date, id) {
    const record = history[date];

    if (!record) return;

    record.expenses = record.expenses.filter(
        item => item.id !== id
    );

    saveHistory();
    updateDisplay();
}

// DELETE ONE SAVING
function deleteSaving(date, id) {
    const record = history[date];

    if (!record) return;

    record.savings = record.savings.filter(
        item => item.id !== id
    );

    saveHistory();
    updateDisplay();
}

// DELETE ONE DAY'S HISTORY
function deleteDayHistory(date) {
    if (!history[date]) return;

    const confirmDelete = confirm(
        `Delete the entire history for ${date}? This removes only that day's allowance, expenses, and savings.`
    );

    if (!confirmDelete) return;

    delete history[date];

    saveHistory();
    updateDisplay();

    alert(`History for ${date} has been deleted.`);
}

// DISPLAY EXPENSES
function displayExpenses(record) {
    const list = document.getElementById("expenseList");
    const empty = document.getElementById("emptyMessage");

    list.innerHTML = "";

    empty.style.display = record.expenses.length ? "none" : "block";

    record.expenses.forEach(expense => {
        const item = document.createElement("div");
        item.className = "expense-item";

        const details = document.createElement("div");
        details.className = "item-details";

        const name = document.createElement("strong");
        name.textContent = expense.name;

        const category = document.createElement("small");
        category.textContent = expense.category;

        const amount = document.createElement("strong");
        amount.textContent = formatMoney(expense.amount);

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "Delete";

        remove.addEventListener("click", () => {
            deleteExpense(selectedDate, expense.id);
        });

        details.append(name, category);
        item.append(details, amount, remove);

        list.appendChild(item);
    });
}

// DISPLAY SAVINGS
function displaySavings(record) {
    const list = document.getElementById("todaySavingsList");

    list.innerHTML = "";

    record.savings.forEach(saving => {
        const item = document.createElement("div");
        item.className = "saving-item";

        const amount = document.createElement("strong");
        amount.textContent = formatMoney(saving.amount);

        const remove = document.createElement("button");
        remove.className = "delete-btn";
        remove.textContent = "Delete";

        remove.addEventListener("click", () => {
            deleteSaving(selectedDate, saving.id);
        });

        item.append(amount, remove);
        list.appendChild(item);
    });
}

// SEARCH HISTORY BY DATE
document.getElementById("searchHistoryBtn").addEventListener("click", function () {
    const searchDate = document.getElementById("historySearchDate").value;

    if (!searchDate) {
        alert("Please select a date to search.");
        return;
    }

    historySearchDate = searchDate;
    displayHistory();
});

// SHOW ALL HISTORY
document.getElementById("clearHistorySearch").addEventListener("click", function () {
    historySearchDate = "";
    document.getElementById("historySearchDate").value = "";

    displayHistory();
});

// DISPLAY HISTORY
function displayHistory() {
    const list = document.getElementById("historyList");
    const empty = document.getElementById("emptyHistory");
    const message = document.getElementById("searchMessage");

    list.innerHTML = "";

    let dates = Object.keys(history).sort(
        (a, b) => b.localeCompare(a)
    );

    if (historySearchDate) {
        dates = dates.filter(date => date === historySearchDate);

        message.textContent = dates.length
            ? "Showing history for " + historySearchDate
            : "No history found for " + historySearchDate;
    } else {
        message.textContent = "";
    }

    empty.style.display = dates.length ? "none" : "block";

    empty.textContent = historySearchDate
        ? "No history found for this date."
        : "No history available yet.";

    dates.forEach(date => {
        const record = history[date];
        const row = document.createElement("tr");

        const values = [
            date,
            formatMoney(record.budget),
            formatMoney(getExpenseTotal(record)),
            formatMoney(getSavingsTotal(record)),
            formatMoney(getRemaining(record))
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-day-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", () => {
            deleteDayHistory(date);
        });

        actionCell.appendChild(deleteButton);
        row.appendChild(actionCell);

        list.appendChild(row);
    });
}

// UPDATE DASHBOARD
function updateDisplay() {
    const record = getSelectedRecord();

    const expenses = getExpenseTotal(record);
    const savings = getSavingsTotal(record);
    const remaining = getRemaining(record);

    displaySelectedDate();

    document.getElementById("budgetDisplay").textContent =
        formatMoney(record.budget);

    document.getElementById("summaryBudget").textContent =
        formatMoney(record.budget);

    document.getElementById("expenseDisplay").textContent =
        formatMoney(expenses);

    document.getElementById("todaySavingsDisplay").textContent =
        formatMoney(savings);

    document.getElementById("remainingDisplay").textContent =
        formatMoney(remaining);

    const used = expenses + savings;

    const percentage = record.budget > 0
        ? Math.min((used / record.budget) * 100, 100)
        : 0;

    document.getElementById("progressFill").style.width =
        percentage + "%";

    let message = "Enter your allowance to begin.";

    if (record.budget > 0) {
        message = remaining < 0
            ? "You have exceeded your daily allowance."
            : `${percentage.toFixed(1)}% of your allowance has been used.`;
    }

    document.getElementById("budgetMessage").textContent = message;

    const allRecords = Object.values(history);

    const totalSavings = allRecords.reduce(
        (total, day) => total + getSavingsTotal(day), 0
    );

    const savingDays = allRecords.filter(
        day => getSavingsTotal(day) > 0
    ).length;

    document.getElementById("totalSavingsDisplay").textContent =
        formatMoney(totalSavings);

    document.getElementById("savingDaysDisplay").textContent =
        savingDays;

    displayExpenses(record);
    displaySavings(record);
    displayHistory();
}

// START
updateDisplay();
