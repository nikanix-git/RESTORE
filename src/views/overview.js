// ===== Financial Overview View =====
import { getMonthTotal, getExpensesByMonth, getFixedCostTotal, getRecurringCosts, getMonthlyIncome, setMonthlyIncome, getExpenses } from '../store.js';
import { formatCurrency, getMonthName, CATEGORIES, icons, showToast } from '../utils.js';

export function renderOverview(container) {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;

  const income = getMonthlyIncome();
  const monthTotal = getMonthTotal(month, year);
  const prevMonthTotal = getMonthTotal(prevMonth, prevYear);
  const fixedTotal = getFixedCostTotal();
  const variableTotal = Math.max(0, monthTotal - fixedTotal);
  const netBalance = income - monthTotal;
  const savingsRate = income > 0 ? ((netBalance / income) * 100).toFixed(1) : 0;
  const budgetUsed = income > 0 ? Math.min((monthTotal / income) * 100, 100).toFixed(1) : 0;

  // Top 5 categories
  const monthExpenses = getExpensesByMonth(month, year);
  const catTotals = {};
  monthExpenses.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; });
  const topCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const catMax = topCats.length > 0 ? topCats[0][1] : 1;

  // Daily spending trend (bar chart data)
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dailyTotals = new Array(daysInMonth).fill(0);
  monthExpenses.forEach(e => { dailyTotals[e.day - 1] += e.amount; });
  const maxDaily = Math.max(...dailyTotals, 1);

  // Month-over-month change
  const momChange = prevMonthTotal > 0 ? (((monthTotal - prevMonthTotal) / prevMonthTotal) * 100).toFixed(1) : 0;
  const momUp = monthTotal >= prevMonthTotal;

  // Fixed vs Variable ratio for donut
  const totalCosts = fixedTotal + variableTotal;
  const fixedPct = totalCosts > 0 ? ((fixedTotal / totalCosts) * 100).toFixed(0) : 50;

  container.innerHTML = `
    <div class="page-header">
      <h2>Financial Overview</h2>
      <p>${getMonthName(month)} ${year} — Your complete financial snapshot</p>
    </div>

    <!-- Income Setting -->
    <div class="card mb-lg">
      <div class="flex-between">
        <div>
          <div style="font-size:var(--text-xs);font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;">Monthly Income / Budget</div>
          <div style="font-size:var(--text-2xl);font-weight:700;margin-top:4px;" id="income-display">${income > 0 ? formatCurrency(income) : 'Not Set'}</div>
        </div>
        <button class="btn btn-secondary btn-sm" id="set-income-btn">${icons.edit} Set Income</button>
      </div>
    </div>

    <!-- Big Number Cards -->
    <div class="overview-stats grid-5 mb-lg">
      <div class="stat-card" style="--card-accent: var(--accent);">
        <div class="stat-icon" style="background:var(--accent-glow);color:var(--accent);">💰</div>
        <div class="stat-label">Income</div>
        <div class="stat-value">${formatCurrency(income)}</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--danger);">
        <div class="stat-icon" style="background:var(--danger-bg);color:var(--danger);">📉</div>
        <div class="stat-label">Expenses</div>
        <div class="stat-value">${formatCurrency(monthTotal)}</div>
      </div>
      <div class="stat-card" style="--card-accent: ${netBalance >= 0 ? 'var(--success)' : 'var(--danger)'};">
        <div class="stat-icon" style="background:${netBalance >= 0 ? 'var(--success-bg)' : 'var(--danger-bg)'};color:${netBalance >= 0 ? 'var(--success)' : 'var(--danger)'};">⚖️</div>
        <div class="stat-label">Net Balance</div>
        <div class="stat-value" style="color:${netBalance >= 0 ? 'var(--success)' : 'var(--danger)'}">${formatCurrency(Math.abs(netBalance))}</div>
        <div class="stat-sub">${netBalance >= 0 ? 'Surplus' : 'Deficit'}</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--accent-2);">
        <div class="stat-icon" style="background:var(--accent-2-glow);color:var(--accent-2);">📊</div>
        <div class="stat-label">Savings Rate</div>
        <div class="stat-value">${savingsRate}%</div>
      </div>
      <div class="stat-card" style="--card-accent: var(--warning);">
        <div class="stat-icon" style="background:var(--warning-bg);color:var(--warning);">📈</div>
        <div class="stat-label">vs Last Month</div>
        <div class="stat-value" style="color:${momUp ? 'var(--danger)' : 'var(--success)'}">${momUp ? '↑' : '↓'} ${Math.abs(momChange)}%</div>
      </div>
    </div>

    <div class="grid-2 mb-lg">
      <!-- Spending Trend -->
      <div class="card">
        <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">Daily Spending Trend</h3>
        <div class="trend-chart">
          ${dailyTotals.map((val, i) => `
            <div class="trend-bar-wrap" title="Day ${i + 1}: ${formatCurrency(val)}">
              <div class="trend-bar" style="height:${Math.max(val / maxDaily * 100, 2)}%"></div>
              <span class="trend-day">${i + 1}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Budget Utilization -->
      <div class="card">
        <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">Budget Utilization</h3>
        <div class="budget-meter">
          <div class="budget-meter-track">
            <div class="budget-meter-fill" style="width:${budgetUsed}%; background:${Number(budgetUsed) > 90 ? 'var(--danger)' : Number(budgetUsed) > 70 ? 'var(--warning)' : 'var(--accent)'}"></div>
          </div>
          <div class="flex-between mt-sm">
            <span style="font-size:var(--text-xs);color:var(--text-muted);">${budgetUsed}% used</span>
            <span style="font-size:var(--text-xs);color:var(--text-muted);">${formatCurrency(monthTotal)} / ${formatCurrency(income)}</span>
          </div>
        </div>

        <div class="mt-lg">
          <h4 style="font-size:var(--text-sm);font-weight:600;margin-bottom:var(--space-md);">Fixed vs Variable</h4>
          <div class="donut-container">
            <div class="donut" style="--fixed:${fixedPct};--variable:${100 - fixedPct};">
              <div class="donut-center">
                <span style="font-size:var(--text-xs);color:var(--text-muted);">Total</span>
                <span style="font-size:var(--text-sm);font-weight:700;">${formatCurrency(totalCosts)}</span>
              </div>
            </div>
            <div class="donut-legend">
              <div class="donut-legend-item">
                <span class="donut-dot" style="background:var(--accent-2);"></span>
                <span>Fixed: ${formatCurrency(fixedTotal)}</span>
              </div>
              <div class="donut-legend-item">
                <span class="donut-dot" style="background:var(--accent);"></span>
                <span>Variable: ${formatCurrency(variableTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <!-- Top Categories -->
      <div class="card">
        <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">Top Spending Categories</h3>
        ${topCats.length === 0 ? '<p class="text-muted" style="font-size:var(--text-sm);">No data yet</p>' :
          topCats.map(([cat, total], i) => `
            <div class="top-cat-row">
              <span class="top-cat-rank">#${i + 1}</span>
              <span class="top-cat-name">${cat}</span>
              <div class="top-cat-bar-track">
                <div class="top-cat-bar-fill" style="width:${(total / catMax * 100).toFixed(1)}%"></div>
              </div>
              <span class="top-cat-amount">${formatCurrency(total)}</span>
            </div>
          `).join('')}
      </div>

      <!-- Month Comparison -->
      <div class="card">
        <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">Month-over-Month</h3>
        <div class="mom-compare">
          <div class="mom-month">
            <span class="mom-label">${getMonthName(prevMonth)} ${prevYear}</span>
            <span class="mom-value">${formatCurrency(prevMonthTotal)}</span>
            <div class="mom-bar">
              <div class="mom-bar-fill mom-prev" style="width:${prevMonthTotal > 0 ? Math.min((prevMonthTotal / Math.max(prevMonthTotal, monthTotal)) * 100, 100) : 0}%"></div>
            </div>
          </div>
          <div class="mom-month">
            <span class="mom-label">${getMonthName(month)} ${year}</span>
            <span class="mom-value text-accent">${formatCurrency(monthTotal)}</span>
            <div class="mom-bar">
              <div class="mom-bar-fill mom-current" style="width:${monthTotal > 0 ? Math.min((monthTotal / Math.max(prevMonthTotal, monthTotal)) * 100, 100) : 0}%"></div>
            </div>
          </div>
          <div class="mom-diff mt-md">
            <span style="font-size:var(--text-sm);color:${momUp ? 'var(--danger)' : 'var(--success)'};">
              ${momUp ? '↑ Spending increased' : '↓ Spending decreased'} by ${formatCurrency(Math.abs(monthTotal - prevMonthTotal))}
            </span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Set income modal
  document.getElementById('set-income-btn')?.addEventListener('click', () => {
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>Set Monthly Income</h3>
          <button class="modal-close" id="close-income-modal">${icons.close}</button>
        </div>
        <div class="form-group">
          <label>Monthly Income / Budget (₱)</label>
          <input type="number" id="income-input" value="${income}" min="0" step="100" placeholder="e.g. 30000" />
        </div>
        <div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg);">
          <button class="btn btn-secondary" id="cancel-income">Cancel</button>
          <button class="btn btn-primary" id="save-income">Save</button>
        </div>
      </div>
    `;
    const close = () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; };
    document.getElementById('close-income-modal').addEventListener('click', close);
    document.getElementById('cancel-income').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    document.getElementById('save-income').addEventListener('click', () => {
      const val = Number(document.getElementById('income-input').value);
      setMonthlyIncome(val);
      close();
      showToast('Income updated');
      renderOverview(container);
    });
    document.getElementById('income-input').focus();
  });
}
