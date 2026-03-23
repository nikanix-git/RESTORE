// ===== Auth View (Login / Signup) =====
import { login, signup } from '../auth.js';

let currentTab = 'login';

export function renderAuth(container, onSuccess) {
  container.innerHTML = `
    <div class="auth-screen" id="auth-screen">
      <div class="auth-bg">
        <div class="auth-orb auth-orb--1"></div>
        <div class="auth-orb auth-orb--2"></div>
        <div class="auth-orb auth-orb--3"></div>
      </div>
      <div class="auth-card">
        <div class="auth-logo">
          <div class="auth-logo-icon">💸</div>
          <h1>APPUS</h1>
          <p>Your personal expense tracker</p>
        </div>
        <div class="auth-tabs">
          <button class="auth-tab active" data-tab="login" id="auth-tab-login">Log In</button>
          <button class="auth-tab" data-tab="signup" id="auth-tab-signup">Sign Up</button>
        </div>
        <div id="auth-error"></div>
        <form id="auth-form" class="auth-form">
          ${renderLoginFields()}
        </form>
      </div>
    </div>
  `;

  currentTab = 'login';
  bindEvents(container, onSuccess);
}

function renderLoginFields() {
  return `
    <div class="auth-field">
      <label for="auth-username">Username</label>
      <input type="text" id="auth-username" placeholder="Enter your username" autocomplete="username" required />
    </div>
    <div class="auth-field">
      <label for="auth-password">Password</label>
      <input type="password" id="auth-password" placeholder="Enter your password" autocomplete="current-password" required />
      <button type="button" class="password-toggle" data-target="auth-password" aria-label="Toggle password visibility">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    </div>
    <button type="submit" class="auth-submit" id="auth-submit-btn">Log In</button>
    <div class="auth-footer">
      Don't have an account? <a id="auth-switch-to-signup">Sign Up</a>
    </div>
  `;
}

function renderSignupFields() {
  return `
    <div class="auth-field">
      <label for="auth-username">Username</label>
      <input type="text" id="auth-username" placeholder="Choose a username" autocomplete="username" required />
    </div>
    <div class="auth-field">
      <label for="auth-password">Password</label>
      <input type="password" id="auth-password" placeholder="Create a password" autocomplete="new-password" required />
      <button type="button" class="password-toggle" data-target="auth-password" aria-label="Toggle password visibility">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    </div>
    <div class="auth-field">
      <label for="auth-confirm">Confirm Password</label>
      <input type="password" id="auth-confirm" placeholder="Confirm your password" autocomplete="new-password" required />
      <button type="button" class="password-toggle" data-target="auth-confirm" aria-label="Toggle password visibility">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
      </button>
    </div>
    <button type="submit" class="auth-submit" id="auth-submit-btn">Create Account</button>
    <div class="auth-footer">
      Already have an account? <a id="auth-switch-to-login">Log In</a>
    </div>
  `;
}

function bindEvents(container, onSuccess) {
  const form = container.querySelector('#auth-form');
  const tabLogin = container.querySelector('#auth-tab-login');
  const tabSignup = container.querySelector('#auth-tab-signup');

  // Tab switching
  tabLogin.addEventListener('click', () => switchTab('login', container, onSuccess));
  tabSignup.addEventListener('click', () => switchTab('signup', container, onSuccess));

  // Form submit
  form.addEventListener('submit', (e) => handleSubmit(e, onSuccess, container));

  // Footer switch links + password toggles
  bindDynamicEvents(container, onSuccess);
}

function switchTab(tab, container, onSuccess) {
  currentTab = tab;
  const form = container.querySelector('#auth-form');
  const tabLogin = container.querySelector('#auth-tab-login');
  const tabSignup = container.querySelector('#auth-tab-signup');
  const errorDiv = container.querySelector('#auth-error');

  tabLogin.classList.toggle('active', tab === 'login');
  tabSignup.classList.toggle('active', tab === 'signup');
  errorDiv.innerHTML = '';

  form.innerHTML = tab === 'login' ? renderLoginFields() : renderSignupFields();
  form.classList.remove('auth-form');
  void form.offsetWidth; // trigger reflow
  form.classList.add('auth-form');

  // Re-bind form submit
  form.onsubmit = (e) => handleSubmit(e, onSuccess, container);
  bindDynamicEvents(container, onSuccess);
}

function bindDynamicEvents(container, onSuccess) {
  // Footer switch links
  const switchToSignup = container.querySelector('#auth-switch-to-signup');
  const switchToLogin = container.querySelector('#auth-switch-to-login');
  if (switchToSignup) switchToSignup.addEventListener('click', () => switchTab('signup', container, onSuccess));
  if (switchToLogin) switchToLogin.addEventListener('click', () => switchTab('login', container, onSuccess));

  // Password toggles
  container.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = container.querySelector(`#${targetId}`);
      if (input) {
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        btn.innerHTML = isPassword
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
    });
  });
}

function handleSubmit(e, onSuccess, container) {
  e.preventDefault();
  const errorDiv = container.querySelector('#auth-error');
  const username = container.querySelector('#auth-username')?.value;
  const password = container.querySelector('#auth-password')?.value;
  const submitBtn = container.querySelector('#auth-submit-btn');

  if (currentTab === 'signup') {
    const confirm = container.querySelector('#auth-confirm')?.value;
    if (password !== confirm) {
      showError(errorDiv, 'Passwords do not match');
      return;
    }
    const result = signup(username, password);
    if (!result.success) {
      showError(errorDiv, result.error);
      return;
    }
  } else {
    const result = login(username, password);
    if (!result.success) {
      showError(errorDiv, result.error);
      return;
    }
  }

  // Success — show brief loading then proceed
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<span class="auth-spinner"></span> Loading...';
  setTimeout(() => {
    onSuccess();
  }, 600);
}

function showError(errorDiv, message) {
  errorDiv.innerHTML = `
    <div class="auth-error">
      <span class="auth-error-icon">⚠</span>
      <span>${message}</span>
    </div>
  `;
}
