// ===== Main Entry Point =====
import './styles/index.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/expenses.css';
import './styles/recurring.css';
import './styles/calendar.css';
import './styles/history.css';
import './styles/overview.css';
import './styles/components.css';

import { isAuthenticated, logout, getCurrentUser } from './auth.js';
import { initStore } from './store.js';
import { registerViews, renderNavigation, initRouter, showAppShell, hideAppShell } from './router.js';
import { renderDashboard } from './views/dashboard.js';
import { renderExpenses } from './views/expenses.js';
import { renderRecurring } from './views/recurring.js';
import { renderCalendar } from './views/calendar.js';
import { renderHistory } from './views/history.js';
import { renderOverview } from './views/overview.js';
import { renderSummaries } from './views/summaries.js';
import { renderAuth } from './views/auth.js';

function bootApp() {
  initStore();

  registerViews({
    '/': renderDashboard,
    '/expenses': renderExpenses,
    '/recurring': renderRecurring,
    '/calendar': renderCalendar,
    '/history': renderHistory,
    '/overview': renderOverview,
    '/summaries': renderSummaries,
  });

  showAppShell();
  renderNavigation(getCurrentUser(), handleLogout);
  initRouter();
}

function handleLogout() {
  logout();
  showAuthScreen();
}

function showAuthScreen() {
  hideAppShell();
  const authRoot = document.getElementById('auth-root');
  authRoot.classList.remove('hidden');
  renderAuth(authRoot, () => {
    authRoot.classList.add('hidden');
    authRoot.innerHTML = '';
    bootApp();
  });
}

// ===== Init =====
if (isAuthenticated()) {
  bootApp();
} else {
  showAuthScreen();
}
