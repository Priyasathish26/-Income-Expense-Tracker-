
// Get HTML elements

const form = document.getElementById("transactionForm");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");

const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");

const transactionList = document.getElementById("transactionList");
const errorMessage = document.getElementById("errorMessage");
const filter = document.getElementById("filter");
const categorySummary = document.getElementById("categorySummary");

// Set today's date automatically

date.value = new Date().toISOString().split("T")[0];

// Load transactions from localStorage

let transactions = [];

// Format currency

const formatMoney = (value) => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(value);
};

// Save transactions

const saveTransactions = () => {
    localStorage.setItem(
        "transactions",
        JSON.stringify(transactions)
    );
};

// Add transaction

form.addEventListener("submit", (event) => {

    event.preventDefault();

    const desc = description.value.trim();
    const money = Number(amount.value);
    const transactionType = type.value;
    const transactionCategory = category.value;
    const transactionDate = date.value;

    // Validation

    if (!desc || !amount.value || !transactionType ||
        !transactionCategory || !transactionDate) {

        errorMessage.textContent =
            "Please fill in all the fields.";

        return;
    }

    if (!Number.isFinite(money) || money <= 0) {

        errorMessage.textContent =
            "Amount must be a positive number.";

        return;
    }

    if (transactionDate > new Date().toLocaleDateString(
        "en-CA", { timeZone: "Asia/Kolkata" }
    )) {
        errorMessage.textContent =
            "Date cannot be in the future.";
        return;
    }

    errorMessage.textContent = "";

    // Create transaction object

    const transaction = {
        id: Date.now().toString() +
            Math.random().toString(36).slice(2),
        description: desc,
        amount: money,
        type: transactionType,
        category: transactionCategory,
        date: transactionDate
    };

    // Add to array

    transactions.push(transaction);

    saveTransactions();

    updateUI();

    form.reset();

    date.value = new Date().toISOString().split("T")[0];

});

// Update Summary Cards

const updateSummary = () => {

    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);

    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);

    const currentBalance = income - expense;

    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    balance.textContent = formatMoney(currentBalance);

};

// Display Transactions

const displayTransactions = () => {

    transactionList.innerHTML = "";

    // Filter transactions

    const filteredTransactions = transactions.filter(item => {
        return filter.value === "all" ||
            item.type === filter.value;
    });

    if (filteredTransactions.length === 0) {

        transactionList.innerHTML = `
            <p class="empty-message">
                No transactions found!
            </p>
        `;

        return;
    }

    filteredTransactions.forEach(item => {

        const div = document.createElement("div");

        div.className = `transaction ${item.type}`;

        const sign = item.type === "income" ? "+" : "-";

        div.innerHTML = `
            <div class="transaction-info">
                <h3>${escapeHTML(item.description)}</h3>
                <small>
                    ${escapeHTML(item.category)} |
                    ${escapeHTML(item.date)}
                </small>
            </div>

            <span class="transaction-amount ${
                item.type === "income"
                    ? "income-text"
                    : "expense-text"
            }">
                ${sign}${formatMoney(item.amount)}
            </span>

            <button class="delete-btn"
                data-id="${item.id}"
                type="button"
                aria-label="Delete ${escapeHTML(item.description)}">
                Delete
            </button>
        `;

        transactionList.appendChild(div);

    });

};

// Escape user text before displaying it in HTML

const escapeHTML = (value) => {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
};

// Delete transaction using event delegation

transactionList.addEventListener("click", (event) => {

    if (!event.target.classList.contains("delete-btn")) {
        return;
    }

    const id = event.target.dataset.id;

    transactions = transactions.filter(
        item => item.id !== id
    );

    saveTransactions();

    updateUI();

});

// Category Summary

const displayCategorySummary = () => {

    categorySummary.innerHTML = "";

    const categoryTotals = {};

    transactions.forEach(item => {

        const key = `${item.type} - ${item.category}`;

        categoryTotals[key] =
            (categoryTotals[key] || 0) + item.amount;

    });

    Object.entries(categoryTotals).forEach(([name, total]) => {

        const div = document.createElement("div");

        div.className = "category-item";

        const nameElement = document.createElement("span");
        nameElement.textContent = name;

        const amountElement = document.createElement("strong");
        amountElement.textContent = formatMoney(total);

        div.append(nameElement, amountElement);

        categorySummary.appendChild(div);

    });

};

// Update all sections

const updateUI = () => {

    updateSummary();

    displayTransactions();

    displayCategorySummary();

};

// Filter transactions

filter.addEventListener("change", displayTransactions);

// Dark and Light Mode

const themeBtn = document.getElementById("themeBtn");

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    themeBtn.textContent = isDark
        ? "☀️ Light Mode"
        : "🌙 Dark Mode";

    localStorage.setItem("darkMode", isDark);

});

// Restore theme

if (localStorage.getItem("darkMode") === "true") {

    document.body.classList.add("dark");

    themeBtn.textContent = "☀️ Light Mode";

}

// Export transactions as CSV

document.getElementById("exportBtn").addEventListener("click", () => {

    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }

    const rows = [
        ["Description", "Amount", "Type", "Category", "Date"],

        ...transactions.map(item => [
            item.description,
            item.amount,
            item.type,
            item.category,
            item.date
        ])
    ];

    const csvContent = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(
        ["\uFEFF" + csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "transactions.csv";

    link.click();

    URL.revokeObjectURL(url);

});

// Load saved data when page opens

updateUI();
