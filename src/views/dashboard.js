// ===== Dashboard View =====
import { getTodayTotal, getWeekTotal, getMonthTotal, getFixedCostTotal, getExpenses, getRecurringCosts, getPayments, ensurePaymentsForMonth, getExpensesByMonth } from '../store.js';
import { formatCurrency, getWeekRange, getToday, getMonthName, icons } from '../utils.js';

export function renderDashboard(container) {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const today = getToday();
  const week = getWeekRange();

  const todayTotal = getTodayTotal();
  const weekTotal = getWeekTotal(week.start, week.end);
  const monthTotal = getMonthTotal(month, year);
  const fixedTotal = getFixedCostTotal();
  const variableTotal = Math.max(0, monthTotal - fixedTotal);

  const recentExpenses = getExpenses().slice(0, 5);
  const payments = ensurePaymentsForMonth(month, year);
  const upcomingBills = payments
    .filter(p => p.status !== 'paid')
    .sort((a, b) => a.dueDay - b.dueDay)
    .slice(0, 5);

  // Category breakdown
  const monthExpenses = getExpensesByMonth(month, year);
  const catTotals = {};
  monthExpenses.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; });
  const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxCat = catEntries.length > 0 ? catEntries[0][1] : 1;

  container.innerHTML = `
    <div class="page-header">
      <h2>Dashboard</h2>
      <p>${today.dayName}, ${getMonthName(month)} ${today.day}, ${year}</p>
    </div>

    <div class="grid-5 mb-lg" id="stat-cards">
      <div class="stat-card" style="--card-accent: var(--accent);">
        <div class="stat-icon" style="background: var(--accent-glow); color: var(--accent);">📅</div>
        <div class="stat-label">Today</div>
        <div class="stat-value">${formatCurrency(todayTotal)}</div>
        <div class="stat-sub">${today.dayName}</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--accent-2);">
        <div class="stat-icon" style="background: var(--accent-2-glow); color: var(--accent-2);">📊</div>
        <div class="stat-label">This Week</div>
        <div class="stat-value">${formatCurrency(weekTotal)}</div>
        <div class="stat-sub">Mon – Sun</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--info);">
        <div class="stat-icon" style="background: var(--info-bg); color: var(--info);">📆</div>
        <div class="stat-label">This Month</div>
        <div class="stat-value">${formatCurrency(monthTotal)}</div>
        <div class="stat-sub">${getMonthName(month)} ${year}</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--warning);">
        <div class="stat-icon" style="background: var(--warning-bg); color: var(--warning);">🔁</div>
        <div class="stat-label">Fixed Costs</div>
        <div class="stat-value">${formatCurrency(fixedTotal)}</div>
        <div class="stat-sub">${getRecurringCosts().filter(c => !c.paused).length} active items</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--success);">
        <div class="stat-icon" style="background: var(--success-bg); color: var(--success);">💰</div>
        <div class="stat-label">Variable Costs</div>
        <div class="stat-value">${formatCurrency(variableTotal)}</div>
        <div class="stat-sub">This month</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="flex-between mb-md">
          <h3 style="font-size: var(--text-base); font-weight: 600;">Recent Expenses</h3>
          <a href="#/expenses" class="btn btn-ghost btn-sm">View All →</a>
        </div>
        <div id="recent-expenses-list">
          ${recentExpenses.length === 0 ? '<div class="empty-state"><div class="empty-icon">💸</div><p>No expenses yet. Start dumping!</p></div>' :
            recentExpenses.map(e => `
              <div class="recent-item">
                <div class="recent-item-info">
                  <span class="recent-item-desc">${e.description}</span>
                  <span class="recent-item-meta">${e.category} · ${e.time || ''}</span>
                </div>
                <span class="recent-item-amount">${formatCurrency(e.amount)}</span>
              </div>
            `).join('')}
        </div>
      </div>

      <div class="card">
        <div class="flex-between mb-md">
          <h3 style="font-size: var(--text-base); font-weight: 600;">Unpaid Bills</h3>
          <a href="#/recurring" class="btn btn-ghost btn-sm">View All →</a>
        </div>
        <div id="upcoming-bills-list">
          ${upcomingBills.length === 0 ? '<div class="empty-state"><div class="empty-icon">✅</div><p>No unpaid bills this month!</p></div>' :
            upcomingBills.map(b => `
              <div class="recent-item">
                <div class="recent-item-info">
                  <span class="recent-item-desc">${b.name}</span>
                  <span class="recent-item-meta">Due day ${b.dueDay} · <span class="badge badge-${b.status}">${b.status}</span></span>
                </div>
                <span class="recent-item-amount">${formatCurrency(b.amount)}</span>
              </div>
            `).join('')}
        </div>
      </div>
    </div>

    <div class="card mt-lg">
      <h3 style="font-size: var(--text-base); font-weight: 600; margin-bottom: var(--space-md);">Category Breakdown — ${getMonthName(month)}</h3>
      <div id="category-breakdown">
        ${catEntries.length === 0 ? '<p class="text-muted" style="font-size:var(--text-sm);">No data yet for this month.</p>' :
          catEntries.map(([cat, total]) => `
            <div class="cat-bar-row">
              <span class="cat-bar-label">${cat}</span>
              <div class="cat-bar-track">
                <div class="cat-bar-fill" style="width:${(total / maxCat * 100).toFixed(1)}%"></div>
              </div>
              <span class="cat-bar-value">${formatCurrency(total)}</span>
            </div>
          `).join('')}
      </div>
    </div>
  `;
}
