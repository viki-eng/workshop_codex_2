const assert = require("node:assert/strict");
const {
  calculateCategoryTotals,
  calculateTotal,
  deleteExpense,
  escapeHtml,
  formatAmount,
  parseExpense,
  sortExpenses,
} = require("./app.js");

const expense = parseExpense({
  amount: "120.505",
  category: " Food ",
  description: " Lunch ",
  date: "2026-06-12",
});

assert.equal(expense.amount, 120.51);
assert.equal(expense.category, "Food");
assert.equal(expense.description, "Lunch");
assert.equal(expense.date, "2026-06-12");

assert.throws(() => parseExpense({ amount: "0", description: "Taxi", date: "2026-06-12" }));
assert.throws(() => parseExpense({ amount: "10", description: " ", date: "2026-06-12" }));
assert.throws(() => parseExpense({ amount: "10", category: " ", description: "Taxi", date: "2026-06-12" }));
assert.throws(() => parseExpense({ amount: "10", description: "Taxi", date: "12/06/2026" }));
assert.throws(() => parseExpense({ amount: "10", description: "Taxi", date: "2026-02-30" }));

assert.equal(
  calculateTotal([
    { amount: 120.5 },
    { amount: 45 },
    { amount: 0.105 },
  ]),
  165.61
);

assert.equal(formatAmount(165.5), "₹165.50");
assert.equal(formatAmount(100000), "₹1,00,000");
assert.deepEqual(calculateCategoryTotals([
  { amount: 100, category: "Food" },
  { amount: 25.5, category: "Travel" },
  { amount: 50, category: "Food" },
  { amount: 10 },
]), [
  { category: "Food", amount: 150 },
  { category: "Travel", amount: 25.5 },
  { category: "Uncategorized", amount: 10 },
]);
assert.deepEqual(deleteExpense([
  { id: "a", amount: 10 },
  { id: "b", amount: 20 },
], "a"), [
  { id: "b", amount: 20 },
]);
assert.equal(escapeHtml("<Dinner & tea>"), "&lt;Dinner &amp; tea&gt;");
assert.deepEqual(
  sortExpenses([
    { date: "2026-06-10", description: "A" },
    { date: "2026-06-12", description: "B" },
  ]).map((item) => item.description),
  ["B", "A"]
);

console.log("App tests passed");
