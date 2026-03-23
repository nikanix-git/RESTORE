// ===== LocalStorage Data Store =====
import { generateId, toDateKey, getToday } from './utils.js';
import { getUserStoragePrefix } from './auth.js';

function getKeys() {
  const prefix = getUserStoragePrefix();
  return {
    expenses: prefix + 'expenses',
    recurring: prefix + 'recurring',
    payments: prefix + 'payments',
    income: prefix + 'income',
  };
}

function load(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; }
  catch { return []; }
}

function save(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ===== EXPENSES =====
export function getExpenses() {
  return load(getKeys().expenses).sort((a, b) => b.timestamp - a.timestamp);
}

export function addExpense({ description, amount, category = 'Other', type = 'Personal' }) {
  const now = new Date();
  const expense = {
    id: generateId(),
    description,
    amount: Number(amount),
    category,
    type,
    timestamp: now.getTime(),
    date: toDateKey(now),
    day: now.getDate(),
    month: now.getMonth(),
    year: now.getFullYear(),
    dayName: now.toLocaleDateString('en-PH', { weekday: 'long' }),
    time: now.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
  };
  const expenses = load(getKeys().expenses);
  expenses.push(expense);
  save(getKeys().expenses, expenses);
  return expense;
}

export function updateExpense(id, updates) {
  const expenses = load(getKeys().expenses);
  const idx = expenses.findIndex(e => e.id === id);
  if (idx >= 0) { Object.assign(expenses[idx], updates); save(getKeys().expenses, expenses); }
  return expenses[idx];
}

export function deleteExpense(id) {
  const expenses = load(getKeys().expenses).filter(e => e.id !== id);
  save(getKeys().expenses, expenses);
}

export function getExpensesByDate(dateKey) {
  return getExpenses().filter(e => e.date === dateKey);
}

export function getExpensesByMonth(month, year) {
  return getExpenses().filter(e => e.month === month && e.year === year);
}

export function getTodayTotal() {
  const today = toDateKey(new Date());
  return getExpensesByDate(today).reduce((s, e) => s + e.amount, 0);
}

export function getWeekTotal(start, end) {
  return getExpenses().filter(e => e.timestamp >= start.getTime() && e.timestamp <= end.getTime()).reduce((s, e) => s + e.amount, 0);
}

export function getMonthTotal(month, year) {
  return getExpensesByMonth(month, year).reduce((s, e) => s + e.amount, 0);
}

// ===== RECURRING COSTS =====
export function getRecurringCosts() {
  return load(getKeys().recurring).sort((a, b) => a.dueDay - b.dueDay);
}

export function addRecurringCost({ name, amount, category = 'Bills', type = 'Personal', dueDay = 1 }) {
  const cost = {
    id: generateId(),
    name,
    amount: Number(amount),
    category,
    type,
    dueDay: Number(dueDay),
    paused: false,
    createdAt: Date.now()
  };
  const costs = load(getKeys().recurring);
  costs.push(cost);
  save(getKeys().recurring, costs);
  return cost;
}

export function updateRecurringCost(id, updates) {
  const costs = load(getKeys().recurring);
  const idx = costs.findIndex(c => c.id === id);
  if (idx >= 0) { Object.assign(costs[idx], updates); save(getKeys().recurring, costs); }
  return costs[idx];
}

export function deleteRecurringCost(id) {
  save(getKeys().recurring, load(getKeys().recurring).filter(c => c.id !== id));
  // Also remove all associated payments
  save(getKeys().payments, load(getKeys().payments).filter(p => p.recurringId !== id));
}

export function togglePauseRecurring(id) {
  const costs = load(getKeys().recurring);
  const idx = costs.findIndex(c => c.id === id);
  if (idx >= 0) { costs[idx].paused = !costs[idx].paused; save(getKeys().recurring, costs); }
  return costs[idx];
}

// ===== RECURRING PAYMENTS (monthly instances) =====
export function getPayments(month, year) {
  return load(getKeys().payments).filter(p => p.month === month && p.year === year);
}

export function getAllPayments() {
  return load(getKeys().payments);
}

export function ensurePaymentsForMonth(month, year) {
  const costs = getRecurringCosts().filter(c => !c.paused);
  const existing = getPayments(month, year);
  const all = load(getKeys().payments);
  let added = false;

  costs.forEach(cost => {
    if (!existing.find(p => p.recurringId === cost.id)) {
      all.push({
        id: generateId(),
        recurringId: cost.id,
        name: cost.name,
        amount: cost.amount,
        category: cost.category,
        type: cost.type,
        dueDay: cost.dueDay,
        month,
        year,
        status: 'unpaid',
        paidAt: null
      });
      added = true;
    }
  });

  if (added) save(getKeys().payments, all);
  return getPayments(month, year);
}

export function updatePaymentStatus(paymentId, status) {
  const all = load(getKeys().payments);
  const idx = all.findIndex(p => p.id === paymentId);
  if (idx >= 0) {
    all[idx].status = status;
    all[idx].paidAt = status === 'paid' ? Date.now() : null;
    save(getKeys().payments, all);
  }
  return all[idx];
}

export function checkOverduePayments() {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const today = now.getDate();
  const all = load(getKeys().payments);
  let changed = false;

  all.forEach(p => {
    if (p.month === month && p.year === year && p.status === 'unpaid' && p.dueDay < today) {
      p.status = 'overdue';
      changed = true;
    }
  });

  if (changed) save(getKeys().payments, all);
}

export function getFixedCostTotal() {
  return getRecurringCosts().filter(c => !c.paused).reduce((s, c) => s + c.amount, 0);
}

// ===== INCOME / BUDGET =====
export function getMonthlyIncome() {
  const val = localStorage.getItem(getKeys().income);
  return val ? Number(val) : 0;
}

export function setMonthlyIncome(amount) {
  localStorage.setItem(getKeys().income, String(Number(amount)));
}

// ===== Init on load =====
export function initStore() {
  const now = new Date();
  ensurePaymentsForMonth(now.getMonth(), now.getFullYear());
  checkOverduePayments();
}
