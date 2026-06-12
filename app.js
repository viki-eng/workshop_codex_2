(function () {
  const storageKey = "personal-expense-tracker:v1";

  function parseExpense(input) {
    const amount = Number(input.amount);
    const description = String(input.description || "").trim();
    const category = String(input.category || "").trim();
    const date = String(input.date || "").trim();

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Enter an amount greater than zero.");
    }
    if (!description) {
      throw new Error("Enter a description.");
    }
    if (!category) {
      throw new Error("Enter a category.");
    }
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      throw new Error("Choose a valid date.");
    }

    return {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      amount: Math.round(amount * 100) / 100,
      category,
      description,
      date,
    };
  }

  function calculateTotal(expenses) {
    return Math.round(
      expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0) * 100
    ) / 100;
  }

  function formatAmount(amount) {
    return new Intl.NumberFormat("en-IN", {
      currency: "INR",
      maximumFractionDigits: 2,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      style: "currency",
    }).format(amount);
  }

  function sortExpenses(expenses) {
    return [...expenses].sort((a, b) => b.date.localeCompare(a.date));
  }

  function deleteExpense(expenses, id) {
    return expenses.filter((expense) => expense.id !== id);
  }

  function calculateCategoryTotals(expenses) {
    const totals = new Map();
    for (const expense of expenses) {
      const category = normalizeCategory(expense.category);
      totals.set(category, calculateTotal([{ amount: totals.get(category) || 0 }, expense]));
    }
    return [...totals.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
  }

  function normalizeCategory(value) {
    return String(value || "").trim() || "Uncategorized";
  }

  function loadExpenses() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveExpenses(expenses) {
    localStorage.setItem(storageKey, JSON.stringify(expenses));
  }

  function initApp(documentRef) {
    const form = documentRef.getElementById("expenseForm");
    const amountInput = documentRef.getElementById("amount");
    const descriptionInput = documentRef.getElementById("description");
    const categoryInput = documentRef.getElementById("category");
    const dateInput = documentRef.getElementById("date");
    const rows = documentRef.getElementById("expenseRows");
    const totalSpend = documentRef.getElementById("totalSpend");
    const emptyState = documentRef.getElementById("emptyState");
    const categoryTotals = documentRef.getElementById("categoryTotals");
    const categoryEmptyState = documentRef.getElementById("categoryEmptyState");
    const formMessage = documentRef.getElementById("formMessage");
    const clearButton = documentRef.getElementById("clearExpenses");

    let expenses = loadExpenses().map((expense) => ({
      ...expense,
      category: normalizeCategory(expense.category),
      id: expense.id || `${expense.date}-${expense.description}-${Math.random().toString(16).slice(2)}`,
    }));
    saveExpenses(expenses);

    dateInput.value = new Date().toISOString().slice(0, 10);

    function render() {
      const sortedExpenses = sortExpenses(expenses);
      rows.innerHTML = "";

      for (const expense of sortedExpenses) {
        const row = documentRef.createElement("tr");
        row.innerHTML = `
          <td>${expense.date}</td>
          <td><span class="category-pill">${escapeHtml(normalizeCategory(expense.category))}</span></td>
          <td>${escapeHtml(expense.description)}</td>
          <td class="amount-column">${formatAmount(Number(expense.amount))}</td>
          <td class="action-column">
            <button class="delete-button" type="button" data-expense-id="${escapeHtml(expense.id)}">Delete</button>
          </td>
        `;
        rows.appendChild(row);
      }

      categoryTotals.innerHTML = "";
      for (const total of calculateCategoryTotals(expenses)) {
        const row = documentRef.createElement("div");
        row.className = "category-total-row";
        row.innerHTML = `
          <span>${escapeHtml(total.category)}</span>
          <strong>${formatAmount(total.amount)}</strong>
        `;
        categoryTotals.appendChild(row);
      }

      totalSpend.textContent = formatAmount(calculateTotal(expenses));
      emptyState.classList.toggle("is-visible", expenses.length === 0);
      categoryEmptyState.classList.toggle("is-visible", expenses.length === 0);
      clearButton.disabled = expenses.length === 0;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      formMessage.classList.remove("error");

      try {
        const expense = parseExpense({
          amount: amountInput.value,
          category: categoryInput.value,
          description: descriptionInput.value,
          date: dateInput.value,
        });
        expenses = [...expenses, expense];
        saveExpenses(expenses);
        render();
        form.reset();
        dateInput.value = new Date().toISOString().slice(0, 10);
        descriptionInput.focus();
        formMessage.textContent = "Expense added.";
      } catch (error) {
        formMessage.textContent = error.message;
        formMessage.classList.add("error");
      }
    });

    clearButton.addEventListener("click", () => {
      expenses = [];
      saveExpenses(expenses);
      render();
      formMessage.textContent = "Expenses cleared.";
      formMessage.classList.remove("error");
    });

    rows.addEventListener("click", (event) => {
      const deleteButton = event.target.closest("[data-expense-id]");
      if (!deleteButton) {
        return;
      }

      expenses = deleteExpense(expenses, deleteButton.dataset.expenseId);
      saveExpenses(expenses);
      render();
      formMessage.textContent = "Expense deleted.";
      formMessage.classList.remove("error");
    });

    render();
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  const api = {
    calculateCategoryTotals,
    calculateTotal,
    deleteExpense,
    escapeHtml,
    formatAmount,
    parseExpense,
    sortExpenses,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (typeof window !== "undefined") {
    window.expenseTracker = api;
    window.addEventListener("DOMContentLoaded", () => initApp(document));
  }
})();
