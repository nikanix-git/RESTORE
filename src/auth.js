// ===== Client-Side Auth Module =====

const USERS_KEY = 'appus_users';
const SESSION_KEY = 'appus_current_user';

function getUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; }
  catch { return {}; }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Simple hash for demo purposes (NOT cryptographically secure)
function simpleHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return 'h' + Math.abs(hash).toString(36);
}

export function signup(username, password) {
  const trimmed = username.trim().toLowerCase();
  if (!trimmed) return { success: false, error: 'Username is required' };
  if (trimmed.length < 3) return { success: false, error: 'Username must be at least 3 characters' };
  if (!password) return { success: false, error: 'Password is required' };
  if (password.length < 4) return { success: false, error: 'Password must be at least 4 characters' };

  const users = getUsers();
  if (users[trimmed]) return { success: false, error: 'Username already taken' };

  const userId = 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  users[trimmed] = {
    id: userId,
    username: trimmed,
    displayName: username.trim(),
    passwordHash: simpleHash(password),
    createdAt: Date.now()
  };
  saveUsers(users);

  // Auto-login after signup
  const session = { id: userId, username: trimmed, displayName: username.trim() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { success: true, user: session };
}

export function login(username, password) {
  const trimmed = username.trim().toLowerCase();
  if (!trimmed) return { success: false, error: 'Username is required' };
  if (!password) return { success: false, error: 'Password is required' };

  const users = getUsers();
  const user = users[trimmed];
  if (!user) return { success: false, error: 'Account not found' };
  if (user.passwordHash !== simpleHash(password)) return { success: false, error: 'Incorrect password' };

  const session = { id: user.id, username: user.username, displayName: user.displayName };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { success: true, user: session };
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

export function getCurrentUser() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY)); }
  catch { return null; }
}

export function isAuthenticated() {
  return getCurrentUser() !== null;
}

export function getUserStoragePrefix() {
  const user = getCurrentUser();
  return user ? `appus_${user.id}_` : 'appus_';
}
