import { expect, test } from '@playwright/test';

const apiBaseUrl = 'http://127.0.0.1:3000';
const workerApiBaseUrl = 'https://coffee-workshop-api.madihsiang.workers.dev';
const fakeName = 'E2E 測試使用者';
const fakeEmail = 'e2e@example.invalid';

test.beforeEach(async ({ page }) => {
  const registrations = [];
  const token = 'a'.repeat(43);
  let authenticated = false;
  await page.route(`${workerApiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = {
      'Access-Control-Allow-Origin': 'http://localhost:8000',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Content-Type': 'application/json',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (path === '/api/registrations' && request.method() === 'POST') {
      const registration = { ...request.postDataJSON(), id: 'test-id', createdAt: new Date().toISOString() };
      registrations.push(registration);
      return route.fulfill({ status: 201, headers, body: JSON.stringify(registration) });
    }
    if (path === '/api/admin/login' && request.method() === 'POST') {
      authenticated = true;
      return route.fulfill({ status: 200, headers, body: JSON.stringify({ authenticated: true, token }) });
    }
    if (path === '/api/admin/registrations' && request.method() === 'GET') {
      const allowed = authenticated && request.headers().authorization === `Bearer ${token}`;
      return route.fulfill({ status: allowed ? 200 : 401, headers,
        body: JSON.stringify(allowed ? { registrations } : { code: 'unauthorized' }) });
    }
    if (path === '/api/admin/logout' && request.method() === 'POST') {
      authenticated = false;
      return route.fulfill({ status: 204, headers });
    }
    return route.fulfill({ status: 405, headers, body: JSON.stringify({ code: 'method_not_allowed' }) });
  });
});

test('成功報名後，管理員可在頁面查詢', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('姓名').fill(fakeName);
  await page.getByLabel('Email').fill(fakeEmail);
  await page.getByLabel('報名場次').selectOption('session-01');

  const createdResponse = page.waitForResponse((response) =>
    response.url() === `${workerApiBaseUrl}/api/registrations`
    && response.request().method() === 'POST');
  await page.getByRole('button', { name: /送出報名意願/ }).click();
  expect((await createdResponse).status()).toBe(201);
  await expect(page.getByRole('status').filter({ hasText: '已收到「精品咖啡入門' })).toBeVisible();

  await page.goto('/admin.html');
  await page.getByLabel('帳號').fill('e2e-admin');
  await page.getByLabel('密碼').fill('e2e-password');
  await page.getByRole('button', { name: '登入並查看報名' }).click();

  await expect(page.getByRole('heading', { name: '報名清單' })).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: fakeName });
  await expect(row).toContainText(fakeEmail);
  await expect(row.getByRole('cell')).toHaveCount(3);
  await expect(row.getByRole('cell').nth(2)).toContainText(/\d{4}/);
});

test('錯誤輸入不送出報名', async ({ page, request }) => {
  await page.goto('/');
  let posts = 0;
  page.on('request', (sent) => {
    if (sent.method() === 'POST' && sent.url().endsWith('/api/registrations')) posts += 1;
  });

  await page.getByLabel('Email').fill(fakeEmail);
  await page.getByRole('button', { name: /送出報名意願/ }).click();
  expect(await page.getByLabel('姓名').evaluate((input) => input.validity.valueMissing)).toBe(true);

  await page.getByLabel('姓名').fill(fakeName);
  await page.getByLabel('Email').fill('invalid-email');
  await page.getByRole('button', { name: /送出報名意願/ }).click();
  expect(await page.getByLabel('Email').evaluate((input) => input.validity.typeMismatch)).toBe(true);
  expect(posts).toBe(0);

  const response = await request.post(`${apiBaseUrl}/api/registrations`, {
    data: { name: fakeName, email: 'invalid-email', sessionId: 'session-01' },
  });
  expect(response.status()).toBe(400);
  expect((await response.json()).code).toBe('invalid_registration');
});

test('未登入不能讀取管理員名單', async ({ page, request }) => {
  const protectedResponse = await request.get(`${apiBaseUrl}/api/admin/registrations`);
  expect(protectedResponse.status()).toBe(401);
  expect(await protectedResponse.text()).not.toContain(fakeEmail);

  const oldResponse = await request.get(`${apiBaseUrl}/api/registrations`);
  expect(oldResponse.status()).toBe(405);

  await page.goto('/admin.html');
  await expect(page.getByRole('heading', { name: '管理員登入' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '報名清單' })).toBeHidden();
  await expect(page.getByText(fakeEmail)).toHaveCount(0);
});
