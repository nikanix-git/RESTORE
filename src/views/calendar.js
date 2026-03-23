// ===== Calendar View =====
import { getExpensesByDate, getExpensesByMonth, ensurePaymentsForMonth } from '../store.js';
import { formatCurrency, getMonthName, getDaysInMonth, getFirstDayOfMonth, toDateKey, formatDate, icons } from '../utils.js';

export function renderCalendar(container) {
  const now = new Date();
  let viewMonth = now.getMonth();
  let viewYear = now.getFullYear();

  function render() {
    const daysInMonth = getDaysInMonth(viewMonth, viewYear);
    const firstDay = getFirstDayOfMonth(viewMonth, viewYear);
    const payments = ensurePaymentsForMonth(viewMonth, viewYear);
    const todayKey = toDateKey(now);

    // Pre-compute daily totals
    const dailyTotals = {};
    const monthExpenses = getExpensesByMonth(viewMonth, viewYear);
    monthExpenses.forEach(e => { dailyTotals[e.date] = (dailyTotals[e.date] || 0) + e.amount; });

    // Recurring due days
    const dueDays = {};
    payments.forEach(p => {
      if (!dueDays[p.dueDay]) dueDays[p.dueDay] = [];
      dueDays[p.dueDay].push(p);
    });

    // Build calendar grid
    const cells = [];
    // Empty cells for days before first day (Sun=0 adjustment for Mon start)
    const startOffset = (firstDay === 0 ? 6 : firstDay - 1);
    for (let i = 0; i < startOffset; i++) cells.push('<div class="cal-cell cal-empty"></div>');

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const total = dailyTotals[dateKey] || 0;
      const due = dueDays[day] || [];
      const isToday = dateKey === todayKey;
      const hasDue = due.length > 0;
      const hasOverdue = due.some(p => p.status === 'overdue');
      const allPaid = hasDue && due.every(p => p.status === 'paid');

      cells.push(`
        <div class="cal-cell ${isToday ? 'cal-today' : ''}" data-date="${dateKey}" data-day="${day}">
          <div class="cal-day-num">${day}</div>
          ${total > 0 ? `<div class="cal-total">${formatCurrency(total)}</div>` : ''}
          ${hasDue ? `<div class="cal-dots">
            ${due.map(p => `<span class="cal-dot cal-dot-${p.status}" title="${p.name}"></span>`).join('')}
          </div>` : ''}
        </div>
      `);
    }

    const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

    container.innerHTML = `
      <div class="page-header">
        <h2>Calendar</h2>
        <p>View your daily spending and recurring due dates</p>
      </div>

      <div class="card">
        <div class="flex-between mb-md">
          <div class="month-nav">
            <button class="btn-icon btn-ghost" id="cal-prev">${icons.chevronLeft}</button>
            <span class="month-label" id="cal-month-label">${getMonthName(viewMonth)} ${viewYear}</span>
            <button class="btn-icon btn-ghost" id="cal-next">${icons.chevronRight}</button>
          </div>
          <div style="font-size:var(--text-sm); color:var(--text-secondary);">
            Month Total: <strong class="text-accent">${formatCurrency(monthTotal)}</strong>
          </div>
        </div>

        <div class="cal-grid">
          <div class="cal-header">Mon</div>
          <div class="cal-header">Tue</div>
          <div class="cal-header">Wed</div>
          <div class="cal-header">Thu</div>
          <div class="cal-header">Fri</div>
          <div class="cal-header cal-weekend">Sat</div>
          <div class="cal-header cal-weekend">Sun</div>
          ${cells.join('')}
        </div>

        <div class="cal-legend mt-md">
          <span><span class="cal-dot cal-dot-paid"></span> Paid</span>
          <span><span class="cal-dot cal-dot-unpaid"></span> Unpaid</span>
          <span><span class="cal-dot cal-dot-overdue"></span> Overdue</span>
        </div>
      </div>

      <div id="cal-detail-panel" class="card mt-lg" style="display:none;">
        <div class="flex-between mb-md">
          <h3 id="cal-detail-title" style="font-size:var(--text-base); font-weight:600;"></h3>
          <button class="btn-icon btn-ghost" id="close-cal-detail">${icons.close}</button>
        </div>
        <div id="cal-detail-content"></div>
      </div>
    `;

    // Navigation
    document.getElementById('cal-prev').addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      render();
    });
    document.getElementById('cal-next').addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      render();
    });

    // Day click
    container.querySelectorAll('.cal-cell:not(.cal-empty)').forEach(cell => {
      cell.addEventListener('click', () => {
        const dateKey = cell.dataset.date;
        const day = Number(cell.dataset.day);
        const expenses = getExpensesByDate(dateKey);
        const dayPayments = dueDays[day] || [];

        const panel = document.getElementById('cal-detail-panel');
        const title = document.getElementById('cal-detail-title');
        const content = document.getElementById('cal-detail-content');

        panel.style.display = 'block';
        title.textContent = formatDate(dateKey);

        let html = '';
        if (expenses.length > 0) {
          html += '<div class="mb-md"><div style="font-size:var(--text-xs);font-weight:600;color:var(--text-muted);margin-bottom:8px;">EXPENSES</div>';
          expenses.forEach(e => {
            html += `<div class="recent-item"><div class="recent-item-info"><span class="recent-item-desc">${e.description}</span><span class="recent-item-meta">${e.category} · ${e.time || ''}</span></div><span class="recent-item-amount">${formatCurrency(e.amount)}</span></div>`;
          });
          html += '</div>';
        }
        if (dayPayments.length > 0) {
          html += '<div><div style="font-size:var(--text-xs);font-weight:600;color:var(--text-muted);margin-bottom:8px;">RECURRING BILLS</div>';
          dayPayments.forEach(p => {
            html += `<div class="recent-item"><div class="recent-item-info"><span class="recent-item-desc">${p.name}</span><span class="recent-item-meta"><span class="badge badge-${p.status}">${p.status}</span></span></div><span class="recent-item-amount">${formatCurrency(p.amount)}</span></div>`;
          });
          html += '</div>';
        }
        if (expenses.length === 0 && dayPayments.length === 0) {
          html = '<p class="text-muted" style="font-size:var(--text-sm);text-align:center;padding:var(--space-md);">No activity on this day</p>';
        }
        content.innerHTML = html;

        // Scroll to panel on mobile
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.getElementById('close-cal-detail')?.addEventListener('click', () => {
      document.getElementById('cal-detail-panel').style.display = 'none';
    });
  }

  render();
}
