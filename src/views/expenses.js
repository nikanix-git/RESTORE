// ===== Quick Expense Dump View =====
import { addExpense, getExpenses, updateExpense, deleteExpense } from '../store.js';
import { parseExpenseInput, formatCurrency, formatDate, CATEGORIES, TYPES, icons, showToast } from '../utils.js';

export function renderExpenses(container) {
  container.innerHTML = `
    <div class="page-header">
      <h2>Quick Expense Dump</h2>
      <p>Type something like "Coffee 200" and press Enter</p>
    </div>

    <div class="expense-input-card card">
      <div class="expense-input-row">
        <div class="expense-input-wrapper">
          <input type="text" id="expense-input" class="expense-main-input" placeholder='e.g. "Grab Taxi 150" or "Lunch 350"' autocomplete="off" />
          <button class="btn btn-primary expense-add-btn" id="add-expense-btn">${icons.plus} Add</button>
        </div>
        <div class="expense-options">
          <select id="expense-category" title="Category">
            ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
          </select>
          <div class="type-toggle" id="type-toggle">
            ${TYPES.map((t, i) => `<button class="type-btn ${i === 0 ? 'active' : ''}" data-type="${t}">${t}</button>`).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="expense-list-section mt-lg" id="expense-list-section"></div>
  `;

  const input = document.getElementById('expense-input');
  const addBtn = document.getElementById('add-expense-btn');
  const categorySelect = document.getElementById('expense-category');
  const typeToggle = document.getElementById('type-toggle');
  let selectedType = 'Personal';

  // Type toggle
  typeToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('.type-btn');
    if (!btn) return;
    typeToggle.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedType = btn.dataset.type;
  });

  function handleAdd() {
    const parsed = parseExpenseInput(input.value);
    if (!parsed) {
      showToast('Enter description and amount, e.g. "Coffee 200"', 'error');
      input.focus();
      return;
    }
    addExpense({
      description: parsed.description,
      amount: parsed.amount,
      category: categorySelect.value,
      type: selectedType
    });
    input.value = '';
    input.focus();
    showToast(`Added ${formatCurrency(parsed.amount)} for "${parsed.description}"`);
    renderExpenseList();
  }

  addBtn.addEventListener('click', handleAdd);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleAdd(); });
  input.focus();

  function renderExpenseList() {
    const section = document.getElementById('expense-list-section');
    const expenses = getExpenses();

    // Group by date
    const groups = {};
    expenses.forEach(e => {
      if (!groups[e.date]) groups[e.date] = [];
      groups[e.date].push(e);
    });

    if (Object.keys(groups).length === 0) {
      section.innerHTML = '<div class="empty-state"><div class="empty-icon">📝</div><p>No expenses recorded yet.<br>Start by typing above!</p></div>';
      return;
    }

    section.innerHTML = Object.entries(groups).map(([date, items]) => {
      const total = items.reduce((s, e) => s + e.amount, 0);
      return `
        <div class="expense-day-group">
          <div class="expense-day-header">
            <span>${formatDate(date)} · ${items[0]?.dayName || ''}</span>
            <span class="text-accent">${formatCurrency(total)}</span>
          </div>
          <div class="expense-day-items">
            ${items.map(e => `
              <div class="expense-item" data-id="${e.id}">
                <div class="expense-item-left">
                  <span class="expense-item-desc">${e.description}</span>
                  <span class="expense-item-meta">
                    <span class="badge badge-${e.type.toLowerCase()}">${e.type}</span>
                    ${e.category} · ${e.time || ''}
                  </span>
                </div>
                <div class="expense-item-right">
                  <span class="expense-item-amount">${formatCurrency(e.amount)}</span>
                  <div class="expense-item-actions">
                    <button class="btn-icon btn-ghost edit-expense" data-id="${e.id}" title="Edit">${icons.edit}</button>
                    <button class="btn-icon btn-ghost delete-expense" data-id="${e.id}" title="Delete">${icons.trash}</button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }).join('');

    // Event delegation for edit/delete
    section.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.delete-expense');
      if (deleteBtn) {
        deleteExpense(deleteBtn.dataset.id);
        showToast('Expense deleted', 'info');
        renderExpenseList();
        return;
      }

      const editBtn = e.target.closest('.edit-expense');
      if (editBtn) {
        openEditModal(editBtn.dataset.id);
      }
    });
  }

  function openEditModal(id) {
    const expense = getExpenses().find(e => e.id === id);
    if (!expense) return;
    const overlay = document.getElementById('modal-overlay');
    overlay.classList.remove('hidden');
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h3>Edit Expense</h3>
          <button class="modal-close" id="close-edit-modal">${icons.close}</button>
        </div>
        <div class="form-group">
          <label>Description</label>
          <input type="text" id="edit-desc" value="${expense.description}" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Amount (₱)</label>
            <input type="number" id="edit-amount" value="${expense.amount}" min="0" step="0.01" />
          </div>
          <div class="form-group">
            <label>Category</label>
            <select id="edit-category">
              ${CATEGORIES.map(c => `<option value="${c}" ${c === expense.category ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Type</label>
          <select id="edit-type">
            ${TYPES.map(t => `<option value="${t}" ${t === expense.type ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex; gap:var(--space-sm); justify-content:flex-end; margin-top:var(--space-lg);">
          <button class="btn btn-secondary" id="cancel-edit">Cancel</button>
          <button class="btn btn-primary" id="save-edit">Save Changes</button>
        </div>
      </div>
    `;

    const close = () => { overlay.classList.add('hidden'); overlay.innerHTML = ''; };
    document.getElementById('close-edit-modal').addEventListener('click', close);
    document.getElementById('cancel-edit').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    document.getElementById('save-edit').addEventListener('click', () => {
      updateExpense(id, {
        description: document.getElementById('edit-desc').value,
        amount: Number(document.getElementById('edit-amount').value),
        category: document.getElementById('edit-category').value,
        type: document.getElementById('edit-type').value
      });
      close();
      showToast('Expense updated');
      renderExpenseList();
    });
  }

  renderExpenseList();
}
