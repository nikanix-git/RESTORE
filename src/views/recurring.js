// ===== Recurring Fixed Costs View =====
import { getRecurringCosts, addRecurringCost, updateRecurringCost, deleteRecurringCost, togglePauseRecurring, ensurePaymentsForMonth, getPayments, updatePaymentStatus } from '../store.js';
import { formatCurrency, CATEGORIES, TYPES, icons, showToast, getMonthName } from '../utils.js';

export function renderRecurring(container) {
  const now = new Date();
  let viewMonth = now.getMonth();
  let viewYear = now.getFullYear();
  let filter = 'all';
  let catFilter = '';

  function render() {
    const costs = getRecurringCosts();
    const payments = ensurePaymentsForMonth(viewMonth, viewYear);

    // Apply filters
    let filteredPayments = [...payments];
    if (filter !== 'all') filteredPayments = filteredPayments.filter(p => p.status === filter);
    if (catFilter) filteredPayments = filteredPayments.filter(p => p.category === catFilter);

    const paidTotal = payments.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
    const remainingTotal = payments.filter(p => p.status !== 'paid').reduce((s, p) => s + p.amount, 0);

    container.innerHTML = `
      <div class="page-header">
        <h2>Recurring Fixed Costs</h2>
        <p>Manage your monthly bills and track payment status</p>
      </div>

      <div class="grid-2">
        <!-- Manager Panel -->
        <div>
          <div class="card">
            <div class="flex-between mb-md">
              <h3 style="font-size:var(--text-base); font-weight:600;">Add Recurring Cost</h3>
            </div>
            <div class="form-group">
              <label>Name</label>
              <input type="text" id="rec-name" placeholder="e.g. Electricity" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Amount (₱)</label>
                <input type="number" id="rec-amount" placeholder="0.00" min="0" step="0.01" />
              </div>
              <div class="form-group">
                <label>Due Day (1-31)</label>
                <input type="number" id="rec-due" placeholder="1" min="1" max="31" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Category</label>
                <select id="rec-category">
                  ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Type</label>
                <select id="rec-type">
                  ${TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}
                </select>
              </div>
            </div>
            <button class="btn btn-primary" id="add-rec-btn" style="width:100%; margin-top:var(--space-sm);">${icons.plus} Add Recurring Cost</button>
          </div>

          <div class="card mt-lg">
            <h3 style="font-size:var(--text-base); font-weight:600; margin-bottom:var(--space-md);">All Recurring Costs (${costs.length})</h3>
            <div id="recurring-list">
              ${costs.length === 0 ? '<div class="empty-state"><div class="empty-icon">🔁</div><p>No recurring costs yet</p></div>' :
                costs.map(c => `
                  <div class="rec-item ${c.paused ? 'rec-paused' : ''}">
                    <div class="rec-item-info">
                      <span class="rec-item-name">${c.name}</span>
                      <span class="rec-item-meta">Due day ${c.dueDay} · ${c.category} · <span class="badge badge-${c.type.toLowerCase()}">${c.type}</span>${c.paused ? ' · <span class="text-warning">Paused</span>' : ''}</span>
                    </div>
                    <div class="rec-item-right">
                      <span class="rec-item-amount">${formatCurrency(c.amount)}</span>
                      <div class="rec-item-actions">
                        <button class="btn-icon btn-ghost toggle-pause" data-id="${c.id}" title="${c.paused ? 'Resume' : 'Pause'}">${c.paused ? icons.play : icons.pause}</button>
                        <button class="btn-icon btn-ghost edit-rec" data-id="${c.id}" title="Edit">${icons.edit}</button>
                        <button class="btn-icon btn-ghost delete-rec" data-id="${c.id}" title="Delete">${icons.trash}</button>
                      </div>
                    </div>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>

        <!-- Monthly Checklist Panel -->
        <div>
          <div class="card">
            <div class="flex-between mb-md">
              <h3 style="font-size:var(--text-base); font-weight:600;">Monthly Checklist</h3>
              <div class="month-nav">
                <button class="btn-icon btn-ghost" id="prev-month">${icons.chevronLeft}</button>
                <span class="month-label" id="month-label">${getMonthName(viewMonth)} ${viewYear}</span>
                <button class="btn-icon btn-ghost" id="next-month">${icons.chevronRight}</button>
              </div>
            </div>

            <div class="filter-bar">
              <button class="filter-chip ${filter === 'all' ? 'active' : ''}" data-filter="all">All</button>
              <button class="filter-chip ${filter === 'paid' ? 'active' : ''}" data-filter="paid">✅ Paid</button>
              <button class="filter-chip ${filter === 'unpaid' ? 'active' : ''}" data-filter="unpaid">⏳ Unpaid</button>
              <button class="filter-chip ${filter === 'overdue' ? 'active' : ''}" data-filter="overdue">🔴 Overdue</button>
              <select id="cat-filter" class="filter-select" style="padding:6px 10px; font-size:var(--text-xs); border-radius:var(--radius-full);">
                <option value="">All Categories</option>
                ${CATEGORIES.map(c => `<option value="${c}" ${catFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>

            <div class="checklist-summary">
              <div class="checklist-summary-item">
                <span class="text-success">Paid</span>
                <strong class="text-success">${formatCurrency(paidTotal)}</strong>
              </div>
              <div class="checklist-summary-item">
                <span class="text-warning">Remaining</span>
                <strong class="text-warning">${formatCurrency(remainingTotal)}</strong>
              </div>
            </div>

            <div id="checklist-list">
              ${filteredPayments.length === 0 ? '<div class="empty-state" style="padding:var(--space-lg);"><p class="text-muted">No items match your filters</p></div>' :
                filteredPayments.map(p => `
                  <div class="checklist-item checklist-${p.status}">
                    <div class="checklist-check" data-id="${p.id}" data-status="${p.status}">
                      ${p.status === 'paid' ? icons.check : ''}
                    </div>
                    <div class="checklist-info">
                      <span class="checklist-name">${p.name}</span>
                      <span class="checklist-meta">Due day ${p.dueDay} · ${p.category}</span>
                    </div>
                    <div class="checklist-right">
                      <span class="checklist-amount">${formatCurrency(p.amount)}</span>
                      <span class="badge badge-${p.status}">${p.status}</span>
                    </div>
                  </div>
                `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    // Event listeners
    document.getElementById('add-rec-btn')?.addEventListener('click', () => {
      const name = document.getElementById('rec-name').value.trim();
      const amount = document.getElementById('rec-amount').value;
      const dueDay = document.getElementById('rec-due').value || 1;
      const category = document.getElementById('rec-category').value;
      const type = document.getElementById('rec-type').value;
      if (!name || !amount) { showToast('Please fill in name and amount', 'error'); return; }
      addRecurringCost({ name, amount, category, type, dueDay });
      showToast(`Added "${name}" as recurring cost`);
      render();
    });

    document.getElementById('prev-month')?.addEventListener('click', () => {
      viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
      render();
    });

    document.getElementById('next-month')?.addEventListener('click', () => {
      viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
      render();
    });

    // Filter chips
    container.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => { filter = chip.dataset.filter; render(); });
    });

    document.getElementById('cat-filter')?.addEventListener('change', (e) => {
      catFilter = e.target.value; render();
    });

    // Checklist toggle
    container.querySelectorAll('.checklist-check').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.dataset.id;
        const currentStatus = el.dataset.status;
        const newStatus = currentStatus === 'paid' ? 'unpaid' : 'paid';
        updatePaymentStatus(id, newStatus);
        showToast(newStatus === 'paid' ? 'Marked as paid ✅' : 'Marked as unpaid');
        render();
      });
    });

    // Recurring list actions
    container.querySelectorAll('.toggle-pause').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = togglePauseRecurring(btn.dataset.id);
        showToast(c?.paused ? 'Paused' : 'Resumed');
        render();
      });
    });

    container.querySelectorAll('.delete-rec').forEach(btn => {
      btn.addEventListener('click', () => {
        deleteRecurringCost(btn.dataset.id);
        showToast('Deleted', 'info');
        render();
      });
    });

    container.querySelectorAll('.edit-rec').forEach(btn => {
      btn.addEventListener('click', () => openEditRecModal(btn.dataset.id));
    });
  }

  function openEditRecModal(id) {
    const cost = getRecurringCosts().find(c => c.id === id);
    if (!cost) return;
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>Edit Recurring Cost</h3>
          <button class="modal-close" id="close-rec-modal">${icons.close}</button>
        </div>
        <div class="form-group">
          <label>Name</label>
          <input type="text" id="edit-rec-name" value="${cost.name}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Amount (₱)</label>
            <input type="number" id="edit-rec-amount" value="${cost.amount}" min="0" step="0.01" />
          </div>
          <div class="form-group">
            <label>Due Day</label>
            <input type="number" id="edit-rec-due" value="${cost.dueDay}" min="1" max="31" />
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Category</label>
            <select id="edit-rec-category">${CATEGORIES.map(c => `<option value="${c}" ${c === cost.category ? 'selected' : ''}>${c}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label>Type</label>
            <select id="edit-rec-type">${TYPES.map(t => `<option value="${t}" ${t === cost.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
          </div>
        </div>
        <div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg);">
          <button class="btn btn-secondary" id="cancel-rec-edit">Cancel</button>
          <button class="btn btn-primary" id="save-rec-edit">Save</button>
        </div>
      </div>
    `;

    const close = () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; };
    document.getElementById('close-rec-modal').addEventListener('click', close);
    document.getElementById('cancel-rec-edit').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    document.getElementById('save-rec-edit').addEventListener('click', () => {
      updateRecurringCost(id, {
        name: document.getElementById('edit-rec-name').value,
        amount: Number(document.getElementById('edit-rec-amount').value),
        dueDay: Number(document.getElementById('edit-rec-due').value),
        category: document.getElementById('edit-rec-category').value,
        type: document.getElementById('edit-rec-type').value,
      });
      close();
      showToast('Updated');
      render();
    });
  }

  render();
}
