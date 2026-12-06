import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminAuth } from './admin-auth.mjs';
import { handleAdminRequest } from './admin-routes.mjs';

const frontendOrigin = 'http://localhost:8000';

async function callAdmin({ path, method = 'GET', origin = frontendOrigin, cookie, value, auth, registrations }) {
  const request = { method, headers: { origin, cookie, 'content-type': 'application/json' } };
  const response = {
    status: null,
    headers: {},
    body: undefined,
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    end(body) { this.body = body; },
  };
  const sendJson = (target, status, body, headers = {}) => {
    target.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
    target.end(JSON.stringify(body));
  };
  await handleAdminRequest(request, response, {
    path, origin, frontendOrigin,
    corsHeaders: origin === frontendOrigin ? { 'Access-Control-Allow-Origin': frontendOrigin } : {},
    auth, registrations, sendJson, readJson: async () => ({ value }),
  });
  return response;
}

test('admin routes require configuration and a valid session before reading records', async () => {
  const record = { id: 'id', name: '測試', email: 'test@example.com', sessionId: 'session-01', createdAt: '2026-12-06T00:00:00.000Z' };
  const registrations = { list: () => [record] };
  const disabled = createAdminAuth({ username: '', password: '' });
  let result = await callAdmin({ path: '/api/admin/registrations', auth: disabled, registrations });
  assert.equal(result.status, 503);
  assert.ok(!result.body.includes(record.email));

  const auth = createAdminAuth({ username: 'host', password: 'secret' });
  result = await callAdmin({ path: '/api/admin/registrations', auth, registrations });
  assert.equal(result.status, 401);
  assert.ok(!result.body.includes(record.email));

  result = await callAdmin({ path: '/api/admin/login', method: 'POST', value: { username: 'host', password: 'wrong' }, auth, registrations });
  assert.equal(result.status, 401);
  assert.equal(result.headers['Set-Cookie'], undefined);

  result = await callAdmin({ path: '/api/admin/login', method: 'POST', value: { username: 'host', password: 'secret' }, auth, registrations });
  assert.equal(result.status, 200);
  assert.equal(result.headers['Access-Control-Allow-Credentials'], 'true');
  const cookie = result.headers['Set-Cookie'].split(';', 1)[0];

  result = await callAdmin({ path: '/api/admin/registrations', cookie, auth, registrations });
  assert.equal(result.status, 200);
  assert.deepEqual(JSON.parse(result.body), { registrations: [record] });

  result = await callAdmin({ path: '/api/admin/logout', method: 'POST', cookie, auth, registrations });
  assert.equal(result.status, 204);
  assert.match(result.headers['Set-Cookie'], /Max-Age=0/);

  result = await callAdmin({ path: '/api/admin/registrations', cookie, auth, registrations });
  assert.equal(result.status, 401);
});

test('admin routes reject unapproved login origins and preflight only the configured origin', async () => {
  const auth = createAdminAuth({ username: 'host', password: 'secret' });
  const registrations = { list: () => [] };
  let result = await callAdmin({
    path: '/api/admin/login', method: 'POST', origin: 'http://localhost:9000',
    value: { username: 'host', password: 'secret' }, auth, registrations,
  });
  assert.equal(result.status, 403);
  assert.equal(result.headers['Set-Cookie'], undefined);
  assert.equal(result.headers['Access-Control-Allow-Credentials'], undefined);

  result = await callAdmin({ path: '/api/admin/login', method: 'OPTIONS', auth, registrations });
  assert.equal(result.status, 204);
  assert.equal(result.headers['Access-Control-Allow-Origin'], frontendOrigin);
  assert.equal(result.headers['Access-Control-Allow-Credentials'], 'true');
  assert.match(result.headers['Access-Control-Allow-Methods'], /POST/);
});
