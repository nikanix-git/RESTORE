// ===== History View =====
import { getExpenses, updateExpense, deleteExpense } from '../store.js';
import { formatCurrency, formatDate, formatTime, CATEGORIES, TYPES, icons, showToast } from '../utils.js';

const PAGE_SIZE = 20;

export function renderHistory(container) {
  let searchQuery = '';
  let filterCategory = '';
  let filterType = '';
  let page = 0;

  function getFiltered() {
    let items = getExpenses();
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(e => e.description.toLowerCase().includes(q));
    }
    if (filterCategory) items = items.filter(e => e.category === filterCategory);
    if (filterType) items = items.filter(e => e.type === filterType);
    return items;
  }

  function render() {
    const filtered = getFiltered();
    const total = filtered.reduce((s, e) => s + e.amount, 0);
    const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
    const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    container.innerHTML = `
      <div class="page-header">
        <h2>Expense History</h2>
        <p>Browse, search, and filter all your past expenses</p>
      </div>

      <div class="card mb-lg">
        <div class="history-controls">
          <div class="history-search">
            ${icons.search}
            <input type="text" id="history-search" placeholder="Search expenses..." value="${searchQuery}" />
          </div>
          <select id="history-cat-filter">
            <option value="">All Categories</option>
            ${CATEGORIES.map(c => `<option value="${c}" ${filterCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
          <select id="history-type-filter">
            <option value="">All Types</option>
            ${TYPES.map(t => `<option value="${t}" ${filterType === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="history-summary mt-md">
          <span>${filtered.length} expenses</span>
          <span>Total: <strong class="text-accent">${formatCurrency(total)}</strong></span>
        </div>
      </div>

      <div class="history-list" id="history-list">
        ${paged.length === 0 ?
          '<div class="empty-state"><div class="empty-icon">🔍</div><p>No expenses found matching your filters</p></div>' :
          paged.map(e => `
            <div class="history-item" data-id="${e.id}">
              <div class="history-item-date">
                <span class="history-date-day">${new Date(e.timestamp).getDate()}</span>
                <span class="history-date-month">${new Date(e.timestamp).toLocaleDateString('en-PH', { month: 'short' })}</span>
                <span class="history-date-year">${e.year}</span>
              </div>
              <div class="history-item-info">
                <span class="history-item-desc">${e.description}</span>
                <span class="history-item-meta">
                  <span class="badge badge-${e.type.toLowerCase()}">${e.type}</span>
                  ${e.category} · ${e.dayName || ''} · ${e.time || ''}
                </span>
              </div>
              <div class="history-item-right">
                <span class="history-item-amount">${formatCurrency(e.amount)}</span>
                <div class="history-item-actions">
                  <button class="btn-icon btn-ghost edit-hist" data-id="${e.id}" title="Edit">${icons.edit}</button>
                  <button class="btn-icon btn-ghost delete-hist" data-id="${e.id}" title="Delete">${icons.trash}</button>
                </div>
              </div>
            </div>
          `).join('')}
      </div>

      ${totalPages > 1 ? `
        <div class="history-pagination mt-lg">
          <button class="btn btn-secondary btn-sm" id="hist-prev" ${page === 0 ? 'disabled' : ''}>← Previous</button>
          <span class="text-muted" style="font-size:var(--text-sm);">Page ${page + 1} of ${totalPages}</span>
          <button class="btn btn-secondary btn-sm" id="hist-next" ${page >= totalPages - 1 ? 'disabled' : ''}>Next →</button>
        </div>
      ` : ''}
    `;

    // Events
    document.getElementById('history-search')?.addEventListener('input', (e) => {
      searchQuery = e.target.value; page = 0; render();
    });
    document.getElementById('history-cat-filter')?.addEventListener('change', (e) => {
      filterCategory = e.target.value; page = 0; render();
    });
    document.getElementById('history-type-filter')?.addEventListener('change', (e) => {
      filterType = e.target.value; page = 0; render();
    });
    document.getElementById('hist-prev')?.addEventListener('click', () => { page--; render(); });
    document.getElementById('hist-next')?.addEventListener('click', () => { page++; render(); });

    // Delete
    container.querySelectorAll('.delete-hist').forEach(btn => {
      btn.addEventListener('click', () => {
        deleteExpense(btn.dataset.id);
        showToast('Expense deleted', 'info');
        render();
      });
    });

    // Edit
    container.querySelectorAll('.edit-hist').forEach(btn => {
      btn.addEventListener('click', () => {
        const expense = getExpenses().find(e => e.id === btn.dataset.id);
        if (!expense) return;
        const overlay = document.getElementById('modal-overlay');
        overlay.classList.remove('hidden');
        overlay.innerHTML = `
          <div class="modal">
            <div class="modal-header">
              <h3>Edit Expense</h3>
              <button class="modal-close" id="close-hist-modal">${icons.close}</button>
            </div>
            <div class="form-group">
              <label>Description</label>
              <input type="text" id="hist-edit-desc" value="${expense.description}" />
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Amount (₱)</label>
                <input type="number" id="hist-edit-amount" value="${expense.amount}" min="0" step="0.01" />
              </div>
              <div class="form-group">
                <label>Category</label>
                <select id="hist-edit-cat">${CATEGORIES.map(c => `<option value="${c}" ${c === expense.category ? 'selected' : ''}>${c}</option>`).join('')}</select>
              </div>
            </div>
            <div class="form-group">
              <label>Type</label>
              <select id="hist-edit-type">${TYPES.map(t => `<option value="${t}" ${t === expense.type ? 'selected' : ''}>${t}</option>`).join('')}</select>
            </div>
            <div style="display:flex;gap:var(--space-sm);justify-content:flex-end;margin-top:var(--space-lg);">
              <button class="btn btn-secondary" id="cancel-hist-edit">Cancel</button>
              <button class="btn btn-primary" id="save-hist-edit">Save</button>
            </div>
          </div>
        `;
        const close = () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; };
        document.getElementById('close-hist-modal').addEventListener('click', close);
        document.getElementById('cancel-hist-edit').addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

        document.getElementById('save-hist-edit').addEventListener('click', () => {
          updateExpense(btn.dataset.id, {
            description: document.getElementById('hist-edit-desc').value,
            amount: Number(document.getElementById('hist-edit-amount').value),
            category: document.getElementById('hist-edit-cat').value,
            type: document.getElementById('hist-edit-type').value,
          });
          close();
          showToast('Expense updated');
          render();
        });
      });
    });

    // Focus search
    document.getElementById('history-search')?.focus();
  }

  render();
}
