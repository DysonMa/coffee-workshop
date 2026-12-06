const API_BASE_URL = 'https://coffee-workshop-api.madihsiang.workers.dev';
let adminToken = null;

const loginPanel = document.querySelector('#login-panel');
const listPanel = document.querySelector('#list-panel');
const loginForm = document.querySelector('#login-form');
const loginStatus = document.querySelector('#login-status');
const listStatus = document.querySelector('#list-status');
const listContent = document.querySelector('#list-content');
const emptyState = document.querySelector('#empty-state');
const tableWrap = document.querySelector('#table-wrap');
const rows = document.querySelector('#registration-rows');
const retryButton = document.querySelector('#retry-button');
const logoutButton = document.querySelector('#logout-button');

function showLogin(message = '', error = false) {
  rows.replaceChildren();
  listContent.hidden = true;
  listPanel.hidden = true;
  loginPanel.hidden = false;
  loginStatus.textContent = message;
  loginStatus.className = error ? 'status error' : 'status';
}

function showList() {
  loginPanel.hidden = true;
  listPanel.hidden = false;
  loginStatus.textContent = '';
}

function renderRegistrations(registrations) {
  if (!Array.isArray(registrations) || !registrations.every((registration) =>
    registration && typeof registration.name === 'string'
    && typeof registration.email === 'string'
    && typeof registration.createdAt === 'string'
    && !Number.isNaN(Date.parse(registration.createdAt)))) {
    throw new Error('Invalid registrations response');
  }

  rows.replaceChildren();
  for (const registration of registrations) {
    const row = document.createElement('tr');
    for (const value of [
      registration.name,
      registration.email,
      new Date(registration.createdAt).toLocaleString('zh-TW'),
    ]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    rows.append(row);
  }
  listContent.hidden = false;
  emptyState.hidden = registrations.length > 0;
  tableWrap.hidden = registrations.length === 0;
  retryButton.hidden = true;
}

async function loadRegistrations() {
  if (!adminToken) {
    showLogin();
    return;
  }
  showList();
  listStatus.textContent = '正在載入報名資料…';
  listStatus.className = 'status';
  retryButton.hidden = true;
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/registrations`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (response.status === 401) {
      adminToken = null;
      showLogin('登入已失效，請重新登入。', true);
      return;
    }
    if (response.status === 503) {
      showLogin('管理功能尚未設定，請先設定後端管理員帳密。', true);
      return;
    }
    if (!response.ok) throw new Error('Could not load registrations');
    const data = await response.json();
    renderRegistrations(data.registrations);
    showList();
    listStatus.textContent = `共 ${data.registrations.length} 筆報名資料`;
  } catch {
    showList();
    listStatus.textContent = '載入失敗，請稍後重試。';
    listStatus.className = 'status error';
    listContent.hidden = false;
    rows.replaceChildren();
    emptyState.hidden = true;
    tableWrap.hidden = true;
    retryButton.hidden = false;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  loginStatus.textContent = '正在登入…';
  loginStatus.className = 'status';
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: loginForm.elements.username.value,
        password: loginForm.elements.password.value,
      }),
    });
    if (response.status === 401) {
      showLogin('帳號或密碼錯誤。', true);
      return;
    }
    if (response.status === 503) {
      showLogin('管理功能尚未設定，請先設定後端管理員帳密。', true);
      return;
    }
    if (!response.ok) throw new Error('Login failed');
    const data = await response.json();
    if (!data || data.authenticated !== true || typeof data.token !== 'string'
      || !/^[A-Za-z0-9_-]{43}$/.test(data.token)) throw new Error('Invalid login response');
    adminToken = data.token;
    loginForm.elements.password.value = '';
    await loadRegistrations();
  } catch {
    showLogin('無法登入，請稍後重試。', true);
  } finally {
    button.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (response.status !== 204 && response.status !== 401) throw new Error('Logout failed');
    adminToken = null;
    loginForm.reset();
    showLogin('已登出。');
  } catch {
    listStatus.textContent = '登出失敗，請稍後重試。';
    listStatus.className = 'status error';
  } finally {
    logoutButton.disabled = false;
  }
});

retryButton.addEventListener('click', () => loadRegistrations());
showLogin();
window.setInterval(() => {
  if (!listPanel.hidden) loadRegistrations();
}, 60_000);
