// ===== Monthly Summaries View =====
import { getExpensesByMonth, getFixedCostTotal, getPayments, ensurePaymentsForMonth } from '../store.js';
import { formatCurrency, getMonthName, CATEGORIES, TYPES, icons } from '../utils.js';

// ===== PDF Generation =====
function generatePDF(monthName, year, total, fixedTotal, variableTotal, expenses, catEntries, typeTotals) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 18;
  const contentW = pageW - margin * 2;
  let y = margin;

  // --- Helper: Format currency for PDF ---
  const fc = (amt) => '\u20B1' + Number(amt).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // --- Helper: Check page break ---
  const checkPage = (needed) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 20) {
      doc.addPage();
      y = margin;
    }
  };

  // ===== Header Band =====
  doc.setFillColor(16, 185, 129); // accent green
  doc.rect(0, 0, pageW, 36, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('APPUS', margin, 16);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Expense Tracker — Monthly Summary', margin, 24);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`${monthName} ${year}`, pageW - margin, 16, { align: 'right' });
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}`, pageW - margin, 24, { align: 'right' });

  y = 46;

  // ===== Summary Cards =====
  const cardW = (contentW - 8) / 3;
  const cards = [
    { label: 'Total Expenses', value: fc(total), sub: `${expenses.length} transactions`, color: [16, 185, 129] },
    { label: 'Fixed Costs', value: fc(fixedTotal), sub: 'Recurring items', color: [99, 102, 241] },
    { label: 'Variable Costs', value: fc(variableTotal), sub: 'Day-to-day spending', color: [245, 158, 11] },
  ];

  cards.forEach((card, i) => {
    const cx = margin + i * (cardW + 4);
    // Card background
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(cx, y, cardW, 28, 2, 2, 'F');
    // Colored top bar
    doc.setFillColor(...card.color);
    doc.rect(cx, y, cardW, 1.5, 'F');
    // Label
    doc.setTextColor(120, 120, 130);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(card.label, cx + 5, y + 8);
    // Value
    doc.setTextColor(30, 30, 40);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(card.value, cx + 5, y + 17);
    // Sub
    doc.setTextColor(150, 150, 160);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(card.sub, cx + 5, y + 23);
  });

  y += 38;

  // ===== Category Breakdown Table =====
  doc.setTextColor(30, 30, 40);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Category Breakdown', margin, y);
  y += 6;

  if (catEntries.length === 0) {
    doc.setTextColor(150, 150, 160);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text('No expenses recorded for this month.', margin, y);
    y += 8;
  } else {
    // Table header
    doc.setFillColor(240, 242, 245);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setTextColor(100, 100, 110);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('Category', margin + 4, y + 5.5);
    doc.text('Amount', margin + contentW * 0.5, y + 5.5);
    doc.text('%', margin + contentW * 0.82, y + 5.5);
    y += 10;

    catEntries.forEach(([cat, amt], idx) => {
      checkPage(8);
      if (idx % 2 === 1) {
        doc.setFillColor(249, 250, 252);
        doc.rect(margin, y - 4.5, contentW, 8, 'F');
      }
      doc.setTextColor(50, 50, 60);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text(cat, margin + 4, y);
      doc.setTextColor(16, 185, 129);
      doc.setFont('helvetica', 'bold');
      doc.text(fc(amt), margin + contentW * 0.5, y);
      doc.setTextColor(80, 80, 90);
      doc.setFont('helvetica', 'normal');
      doc.text(`${total > 0 ? ((amt / total) * 100).toFixed(1) : '0.0'}%`, margin + contentW * 0.82, y);
      y += 7;
    });

    // Total row
    checkPage(10);
    doc.setFillColor(230, 235, 240);
    doc.rect(margin, y - 4.5, contentW, 9, 'F');
    doc.setTextColor(30, 30, 40);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Total', margin + 4, y);
    doc.setTextColor(16, 185, 129);
    doc.text(fc(total), margin + contentW * 0.5, y);
    doc.setTextColor(30, 30, 40);
    doc.text('100.0%', margin + contentW * 0.82, y);
    y += 14;
  }

  // ===== Type Breakdown =====
  checkPage(40);
  doc.setTextColor(30, 30, 40);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Type Breakdown', margin, y);
  y += 7;

  const typeColors = {
    Personal: [16, 185, 129],
    Business: [99, 102, 241],
    Work: [245, 158, 11],
  };

  TYPES.forEach(t => {
    checkPage(14);
    const amt = typeTotals[t] || 0;
    const pct = total > 0 ? ((amt / total) * 100).toFixed(1) : '0.0';

    // Type label
    doc.setTextColor(60, 60, 70);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text(t, margin + 4, y);
    doc.setTextColor(16, 185, 129);
    doc.text(fc(amt), margin + 50, y);
    doc.setTextColor(120, 120, 130);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${pct}%`, margin + contentW - 10, y);

    // Progress bar background
    y += 3;
    doc.setFillColor(230, 232, 236);
    doc.roundedRect(margin + 4, y, contentW - 20, 3, 1.5, 1.5, 'F');

    // Progress bar fill
    const fillW = Math.max(0, (parseFloat(pct) / 100) * (contentW - 20));
    if (fillW > 0) {
      const col = typeColors[t] || [100, 100, 100];
      doc.setFillColor(...col);
      doc.roundedRect(margin + 4, y, fillW, 3, 1.5, 1.5, 'F');
    }

    y += 10;
  });

  // ===== Transaction List (top 15) =====
  if (expenses.length > 0) {
    checkPage(20);
    y += 4;
    doc.setTextColor(30, 30, 40);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Recent Transactions', margin, y);
    y += 6;

    // Header
    doc.setFillColor(240, 242, 245);
    doc.rect(margin, y, contentW, 8, 'F');
    doc.setTextColor(100, 100, 110);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.text('Description', margin + 4, y + 5.5);
    doc.text('Category', margin + contentW * 0.42, y + 5.5);
    doc.text('Type', margin + contentW * 0.62, y + 5.5);
    doc.text('Amount', margin + contentW * 0.8, y + 5.5);
    y += 10;

    const sortedExpenses = [...expenses].sort((a, b) => b.timestamp - a.timestamp).slice(0, 15);
    sortedExpenses.forEach((exp, idx) => {
      checkPage(8);
      if (idx % 2 === 1) {
        doc.setFillColor(249, 250, 252);
        doc.rect(margin, y - 4.5, contentW, 8, 'F');
      }
      doc.setTextColor(50, 50, 60);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');

      // Truncate long descriptions
      const desc = exp.description.length > 28 ? exp.description.slice(0, 26) + '...' : exp.description;
      doc.text(desc, margin + 4, y);
      doc.text(exp.category || '-', margin + contentW * 0.42, y);
      doc.text(exp.type || '-', margin + contentW * 0.62, y);
      doc.setTextColor(16, 185, 129);
      doc.setFont('helvetica', 'bold');
      doc.text(fc(exp.amount), margin + contentW * 0.8, y);
      y += 7;
    });

    if (expenses.length > 15) {
      checkPage(8);
      doc.setTextColor(150, 150, 160);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'italic');
      doc.text(`... and ${expenses.length - 15} more transactions`, margin + 4, y);
      y += 8;
    }
  }

  // ===== Footer =====
  const footerY = doc.internal.pageSize.getHeight() - 10;
  doc.setDrawColor(220, 220, 225);
  doc.line(margin, footerY - 4, pageW - margin, footerY - 4);
  doc.setTextColor(160, 160, 170);
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text('APPUS Expense Tracker', margin, footerY);
  doc.text(`Page 1 of ${doc.getNumberOfPages()}`, pageW - margin, footerY, { align: 'right' });

  // Save
  doc.save(`APPUS_Summary_${monthName}_${year}.pdf`);
}

// ===== Download icon =====
const downloadIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

export function renderSummaries(container) {
  const now = new Date();
  let viewMonth = now.getMonth();
  let viewYear = now.getFullYear();

  function render() {
    const expenses = getExpensesByMonth(viewMonth, viewYear);
    const payments = ensurePaymentsForMonth(viewMonth, viewYear);
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const fixedTotal = payments.reduce((s, p) => s + p.amount, 0);
    const variableTotal = Math.max(0, total - fixedTotal);

    // Category breakdown
    const catTotals = {};
    expenses.forEach(e => { catTotals[e.category] = (catTotals[e.category] || 0) + e.amount; });
    const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

    // Type breakdown
    const typeTotals = {};
    expenses.forEach(e => { typeTotals[e.type] = (typeTotals[e.type] || 0) + e.amount; });

    // Donut data for categories
    const catColors = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#84cc16', '#06b6d4', '#a855f7'];

    container.innerHTML = `
      <div class="page-header">
        <h2>Monthly Summary</h2>
        <p>Detailed breakdown for ${getMonthName(viewMonth)} ${viewYear}</p>
      </div>

      <div class="card mb-lg">
        <div class="flex-between">
          <div class="month-nav">
            <button class="btn-icon btn-ghost" id="sum-prev">${icons.chevronLeft}</button>
            <span class="month-label">${getMonthName(viewMonth)} ${viewYear}</span>
            <button class="btn-icon btn-ghost" id="sum-next">${icons.chevronRight}</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <div style="font-size:var(--text-2xl);font-weight:700;color:var(--accent);">${formatCurrency(total)}</div>
            <button class="btn-pdf-download" id="sum-download-pdf" title="Download PDF Summary">
              ${downloadIcon}
              <span>PDF</span>
            </button>
          </div>
        </div>
      </div>

      <div class="grid-3 mb-lg">
        <div class="stat-card" style="--card-accent:var(--accent);">
          <div class="stat-label">Total Expenses</div>
          <div class="stat-value">${formatCurrency(total)}</div>
          <div class="stat-sub">${expenses.length} transactions</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--accent-2);">
          <div class="stat-label">Fixed Costs</div>
          <div class="stat-value">${formatCurrency(fixedTotal)}</div>
          <div class="stat-sub">${payments.length} recurring items</div>
        </div>
        <div class="stat-card" style="--card-accent:var(--warning);">
          <div class="stat-label">Variable Costs</div>
          <div class="stat-value">${formatCurrency(variableTotal)}</div>
          <div class="stat-sub">Day-to-day spending</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Category Table -->
        <div class="card">
          <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">By Category</h3>
          ${catEntries.length === 0 ? '<p class="text-muted" style="font-size:var(--text-sm);">No data</p>' : `
            <table class="summary-table">
              <thead>
                <tr><th>Category</th><th>Amount</th><th>%</th></tr>
              </thead>
              <tbody>
                ${catEntries.map(([cat, amt]) => `
                  <tr>
                    <td>${cat}</td>
                    <td class="text-accent">${formatCurrency(amt)}</td>
                    <td>${total > 0 ? ((amt / total) * 100).toFixed(1) : 0}%</td>
                  </tr>
                `).join('')}
              </tbody>
              <tfoot>
                <tr><td><strong>Total</strong></td><td class="text-accent"><strong>${formatCurrency(total)}</strong></td><td><strong>100%</strong></td></tr>
              </tfoot>
            </table>
          `}
        </div>

        <!-- Type Split -->
        <div class="card">
          <h3 style="font-size:var(--text-base);font-weight:600;margin-bottom:var(--space-md);">By Type</h3>
          <div class="type-split">
            ${TYPES.map(t => {
              const amt = typeTotals[t] || 0;
              const pct = total > 0 ? ((amt / total) * 100).toFixed(1) : 0;
              return `
                <div class="type-split-row">
                  <div class="type-split-header">
                    <span class="badge badge-${t.toLowerCase()}">${t}</span>
                    <span style="font-size:var(--text-sm);font-weight:600;">${formatCurrency(amt)}</span>
                  </div>
                  <div class="type-split-bar">
                    <div class="type-split-fill type-fill-${t.toLowerCase()}" style="width:${pct}%"></div>
                  </div>
                  <span style="font-size:var(--text-xs);color:var(--text-muted);">${pct}%</span>
                </div>
              `;
            }).join('')}
          </div>

          <div class="mt-lg">
            <h4 style="font-size:var(--text-sm);font-weight:600;margin-bottom:var(--space-md);">Category Distribution</h4>
            <div class="cat-donut-container">
              <div class="cat-donut" style="background:conic-gradient(${catEntries.map(([cat, amt], i) => {
                const start = catEntries.slice(0, i).reduce((s, [, a]) => s + (total > 0 ? (a / total) * 360 : 0), 0);
                const end = start + (total > 0 ? (amt / total) * 360 : 0);
                return `${catColors[i % catColors.length]} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
              }).join(', ') || 'var(--bg-input) 0deg 360deg'});">
                <div class="cat-donut-center">${catEntries.length}<br><small style="color:var(--text-muted);">categories</small></div>
              </div>
              <div class="cat-donut-legend">
                ${catEntries.slice(0, 6).map(([cat, amt], i) => `
                  <div class="cat-legend-item">
                    <span class="donut-dot" style="background:${catColors[i % catColors.length]}"></span>
                    <span style="font-size:var(--text-xs);">${cat}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // PDF Download
    document.getElementById('sum-download-pdf')?.addEventListener('click', () => {
      generatePDF(
        getMonthName(viewMonth), viewYear,
        total, fixedTotal, variableTotal,
        expenses, catEntries, typeTotals
      );
    });

    // Navigation
    document.getElementById('sum-prev')?.addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      render();
    });
    document.getElementById('sum-next')?.addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      render();
    });
  }

  render();
}
