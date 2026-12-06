import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';

const origin = 'http://localhost:8000';
const port = 30_000 + Math.floor(Math.random() * 20_000);
const baseUrl = `http://127.0.0.1:${port}/api/registrations`;

async function startServer() {
  const child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), FRONTEND_ORIGIN: origin },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('API startup timed out')), 5_000);
    child.stdout.on('data', (chunk) => {
      output += chunk.toString();
      if (output.includes('報名 API 已啟動')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.on('error', reject);
    child.on('exit', (code) => reject(new Error(`API exited during startup: ${code}`)));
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

test('registration API validates, stores, queries and clears on restart', async () => {
  let running = await startServer();
  try {
    let response = await fetch(baseUrl);
    assert.deepEqual(await response.json(), { registrations: [] });

    response = await fetch(baseUrl, {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.match(response.headers.get('access-control-allow-methods'), /POST/);
    assert.match(response.headers.get('access-control-allow-headers'), /Content-Type/i);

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

    response = await fetch(baseUrl);
    assert.deepEqual((await response.json()).registrations, [first, second]);
    assert.deepEqual(running.output().trim().split('\n'), [
      `報名 API 已啟動：http://127.0.0.1:${port}`,
      '報名總筆數：1',
      '報名總筆數：2',
    ]);
    assert.ok(!running.output().includes('someone@example.com'));
    assert.ok(!running.output().includes('session-01'));

    await stopServer(running.child);
    running = await startServer();
    response = await fetch(baseUrl);
    assert.deepEqual(await response.json(), { registrations: [] });
  } finally {
    if (running.child.exitCode === null) await stopServer(running.child);
  }
});
