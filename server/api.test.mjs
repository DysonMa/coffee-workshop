import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const origin = 'http://localhost:8000';
const port = 30_000 + Math.floor(Math.random() * 20_000);
const baseUrl = `http://127.0.0.1:${port}/api/registrations`;
const adminUrl = `http://127.0.0.1:${port}/api/admin`;
const adminUsername = 'test-admin';
const adminPassword = 'test-password';

async function startServer(databasePath, { adminEnabled = true } = {}) {
  const child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: {
      ...process.env, PORT: String(port), FRONTEND_ORIGIN: origin, REGISTRATION_DB_PATH: databasePath,
      ADMIN_USERNAME: adminEnabled ? adminUsername : '',
      ADMIN_PASSWORD: adminEnabled ? adminPassword : '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  let errors = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('API startup timed out')), 5_000);
    child.stderr.on('data', (chunk) => { errors += chunk.toString(); });
    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
      if (output.includes('報名 API 已啟動')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`API exited during startup: ${code}\n${errors}`));
    });
  });
  return { child, output: () => output };
}

async function stopServer(child) {
  const closed = once(child, 'exit');
  child.kill();
  await closed;
}

async function post(body, headers = { 'Content-Type': 'application/json', Origin: origin }) {
  return fetch(baseUrl, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
}

async function login(password = adminPassword, loginOrigin = origin) {
  return fetch(`${adminUrl}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: loginOrigin },
    body: JSON.stringify({ username: adminUsername, password }),
  });
}

async function adminList(cookie) {
  return fetch(`${adminUrl}/registrations`, { headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}) } });
}

test('registration API validates, stores, queries and persists on restart', async () => {
  const testDirectory = await mkdtemp(join(tmpdir(), 'registration-api-'));
  const databasePath = join(testDirectory, 'registrations.sqlite');
  let running;
  try {
    running = await startServer(databasePath);
    let response = await fetch(baseUrl);
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'POST, OPTIONS');
    assert.ok(!(await response.text()).includes('registrations'));

    response = await adminList();
    assert.equal(response.status, 401);
    assert.ok(!(await response.text()).includes('registrations'));

    response = await fetch(baseUrl, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.match(response.headers.get('access-control-allow-methods'), /POST/);
    assert.match(response.headers.get('access-control-allow-headers'), /Content-Type/i);

    response = await fetch(`${adminUrl}/login`, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');

    response = await fetch(baseUrl, { headers: { Origin: 'http://localhost:9000' } });
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('access-control-allow-origin'), null);

    response = await post({ name: '測試使用者', email: 'someone@example.com', sessionId: 'session-01' });
    assert.equal(response.status, 201);
    const first = await response.json();
    assert.equal(first.name, '測試使用者');
    assert.equal(first.email, 'someone@example.com');
    assert.equal(first.sessionId, 'session-01');
    assert.ok(first.id);
    assert.ok(!Number.isNaN(Date.parse(first.createdAt)));
    assert.deepEqual(Object.keys(first), ['id', 'name', 'email', 'sessionId', 'createdAt']);

    response = await post({ name: '第二位', email: 'second@example.com', sessionId: 'session-02' });
    assert.equal(response.status, 201);
    const second = await response.json();

    for (const body of [
      { name: ' ', email: 'bad@example.com', sessionId: 'session-01' },
      { name: '測試', email: 'invalid', sessionId: 'session-01' },
      { name: '測試', email: 'bad@example.com', sessionId: 'session-03' },
      { name: '測試', email: 'bad@example.com', sessionId: 'missing' },
    ]) {
      response = await post(body);
      assert.equal(response.status, 400);
      const error = await response.json();
      assert.equal(error.code, 'invalid_registration');
      assert.ok(!JSON.stringify(error).includes('bad@example.com'));
    }

    response = await post('not json');
    assert.equal(response.status, 400);
    response = await post('plain text', { 'Content-Type': 'text/plain' });
    assert.equal(response.status, 415);
    response = await fetch(baseUrl, { method: 'DELETE' });
    assert.equal(response.status, 405);

    response = await login('wrong-password');
    assert.equal(response.status, 401);
    assert.equal(response.headers.get('set-cookie'), null);

    response = await login(adminPassword, 'http://localhost:9000');
    assert.equal(response.status, 403);
    assert.equal(response.headers.get('set-cookie'), null);

    response = await login();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly; SameSite=Strict; Path=\/api\/admin/);
    const cookie = setCookie.split(';', 1)[0];

    response = await adminList(cookie);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).registrations, [first, second]);

    response = await fetch(`${adminUrl}/logout`, { method: 'POST', headers: { Origin: origin, Cookie: cookie } });
    assert.equal(response.status, 204);
    response = await adminList(cookie);
    assert.equal(response.status, 401);

    response = await login();
    assert.equal(response.status, 200);
    const preRestartCookie = response.headers.get('set-cookie').split(';', 1)[0];
    assert.deepEqual(running.output().trim().split('\n'), [
      `報名 API 已啟動：http://127.0.0.1:${port}`,
      '報名總筆數：1',
      '報名總筆數：2',
    ]);
    assert.ok(!running.output().includes('someone@example.com'));
    assert.ok(!running.output().includes('session-01'));
    assert.ok(!running.output().includes(adminPassword));

    await stopServer(running.child);
    running = await startServer(databasePath);
    response = await adminList(preRestartCookie);
    assert.equal(response.status, 401);
    response = await login();
    assert.equal(response.status, 200);
    response = await adminList(response.headers.get('set-cookie').split(';', 1)[0]);
    assert.deepEqual(await response.json(), { registrations: [first, second] });
  } finally {
    if (running && running.child.exitCode === null && running.child.signalCode === null) await stopServer(running.child);
    await rm(testDirectory, { recursive: true, force: true });
  }
});

test('registration API refuses an unusable or incompatible database', async () => {
  const testDirectory = await mkdtemp(join(tmpdir(), 'registration-api-invalid-'));
  try {
    const incompatiblePath = join(testDirectory, 'incompatible.sqlite');
    const database = new DatabaseSync(incompatiblePath);
    database.exec('PRAGMA user_version = 2');
    database.close();

    for (const databasePath of [testDirectory, incompatiblePath]) {
      const child = spawn(process.execPath, ['server/index.mjs'], {
        cwd: new URL('..', import.meta.url),
        env: { ...process.env, PORT: String(port), FRONTEND_ORIGIN: origin, REGISTRATION_DB_PATH: databasePath },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let output = '';
      child.stdout.on('data', (chunk) => { output += chunk.toString(); });
      const [code] = await once(child, 'exit');
      assert.notEqual(code, 0);
      assert.ok(!output.includes('報名 API 已啟動'));
    }

    const reopened = new DatabaseSync(incompatiblePath);
    assert.equal(reopened.prepare('PRAGMA user_version').get().user_version, 2);
    reopened.close();
  } finally {
    await rm(testDirectory, { recursive: true, force: true });
  }
});

test('unconfigured admin endpoints stay closed while registration POST remains available', async () => {
  const testDirectory = await mkdtemp(join(tmpdir(), 'registration-api-no-admin-'));
  let running;
  try {
    running = await startServer(join(testDirectory, 'registrations.sqlite'), { adminEnabled: false });
    let response = await adminList();
    assert.equal(response.status, 503);
    assert.ok(!(await response.text()).includes('registrations'));

    response = await post({ name: '測試', email: 'test@example.com', sessionId: 'session-01' });
    assert.equal(response.status, 201);
  } finally {
    if (running && running.child.exitCode === null && running.child.signalCode === null) await stopServer(running.child);
    await rm(testDirectory, { recursive: true, force: true });
  }
});
