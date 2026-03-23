// ===== Hash-based SPA Router =====
import { icons } from './utils.js';

const routes = {
  '/': { label: 'Dashboard', icon: 'dashboard', mobile: true },
  '/expenses': { label: 'Expenses', icon: 'expenses', mobile: true },
  '/recurring': { label: 'Recurring', icon: 'recurring', mobile: true },
  '/calendar': { label: 'Calendar', icon: 'calendar', mobile: true },
  '/history': { label: 'History', icon: 'history', mobile: true },
  '/overview': { label: 'Overview', icon: 'overview', mobile: false },
  '/summaries': { label: 'Summaries', icon: 'summaries', mobile: false },
};

let currentView = null;
let viewModules = {};

export function registerViews(modules) {
  viewModules = modules;
}

function getPath() {
  return window.location.hash.slice(1) || '/';
}

export function navigate(path) {
  window.location.hash = '#' + path;
}

export async function handleRoute() {
  const path = getPath();
  const main = document.getElementById('main-content');

  // Update nav active states
  document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.path === path);
  });

  // Render view
  if (viewModules[path]) {
    main.innerHTML = '';
    main.style.opacity = '0';
    viewModules[path](main);
    requestAnimationFrame(() => {
      main.style.transition = 'opacity 0.2s ease';
      main.style.opacity = '1';
    });
  }
}

export function showAppShell() {
  document.getElementById('sidebar').classList.remove('hidden');
  document.getElementById('bottom-bar').classList.remove('hidden');
  document.getElementById('main-content').classList.remove('hidden');
}

export function hideAppShell() {
  document.getElementById('sidebar').classList.add('hidden');
  document.getElementById('bottom-bar').classList.add('hidden');
  document.getElementById('main-content').classList.add('hidden');
}

export function renderNavigation(user, onLogout) {
  const sidebar = document.getElementById('sidebar');
  const bottomBar = document.getElementById('bottom-bar');

  const userInitial = user ? user.displayName.charAt(0).toUpperCase() : '?';
  const userName = user ? user.displayName : 'Guest';

  // Sidebar
  sidebar.innerHTML = `
    <div class="sidebar-logo">
      <div class="logo-icon">💸</div>
      <h1>APPUS</h1>
    </div>
    <div class="sidebar-user">
      <div class="sidebar-user-avatar">${userInitial}</div>
      <div class="sidebar-user-info">
        <div class="sidebar-user-name">${userName}</div>
        <div class="sidebar-user-role">Personal Account</div>
      </div>
    </div>
    <div class="nav-section-title">Main</div>
    <div class="sidebar-nav">
      ${Object.entries(routes).map(([path, r]) => `
        <a href="#${path}" class="nav-item" data-path="${path}">
          ${icons[r.icon]}
          <span>${r.label}</span>
        </a>
      `).join('')}
    </div>
    <div style="padding: var(--space-md); margin-top:auto;">
      <div style="padding: var(--space-md); border-radius: var(--radius-md); background: var(--accent-subtle); border: 1px solid var(--border-accent);">
        <div style="font-size: var(--text-xs); color: var(--text-muted); margin-bottom: 4px;">Quick Tip</div>
        <div style="font-size: var(--text-xs); color: var(--text-secondary); line-height: 1.5;">Type <strong style="color:var(--accent);">"Coffee 200"</strong> in Expenses to quickly log ₱200 for coffee.</div>
      </div>
    </div>
    <button class="sidebar-logout" id="sidebar-logout-btn">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
      <span>Log Out</span>
    </button>
  `;

  // Bind logout
  const logoutBtn = sidebar.querySelector('#sidebar-logout-btn');
  if (logoutBtn && onLogout) {
    logoutBtn.addEventListener('click', onLogout);
  }

  // Bottom bar (mobile)
  const mobileRoutes = Object.entries(routes).filter(([, r]) => r.mobile);
  bottomBar.innerHTML = `
    <div class="bottom-bar-nav">
      ${mobileRoutes.map(([path, r]) => `
        <a href="#${path}" class="bottom-nav-item" data-path="${path}">
          ${icons[r.icon]}
          <span>${r.label}</span>
        </a>
      `).join('')}
    </div>
  `;
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}
