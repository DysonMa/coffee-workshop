import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminAuth } from './admin-auth.mjs';

test('admin auth requires configured credentials and never creates a default login', () => {
  const auth = createAdminAuth({ username: '', password: '' });
  assert.equal(auth.enabled, false);
  assert.equal(auth.login({ username: '', password: '' }), null);
  assert.equal(auth.isAuthenticated(''), false);
});

test('admin session expires, logs out and does not survive a new auth instance', () => {
  let currentTime = 1000;
  const options = { username: 'host', password: 'secret', now: () => currentTime };
  const auth = createAdminAuth(options);
  assert.equal(auth.login({ username: 'host', password: 'wrong' }), null);
  assert.equal(auth.login({ username: 'wrong', password: 'secret' }), null);

  const setCookie = auth.login({ username: 'host', password: 'secret' });
  assert.match(setCookie, /HttpOnly; SameSite=Strict; Path=\/api\/admin; Max-Age=3600/);
  const cookie = setCookie.split(';', 1)[0];
  assert.equal(auth.isAuthenticated(cookie), true);
  assert.equal(createAdminAuth(options).isAuthenticated(cookie), false);

  const cleared = auth.logout(cookie);
  assert.match(cleared, /Max-Age=0/);
  assert.equal(auth.isAuthenticated(cookie), false);

  const renewed = auth.login({ username: 'host', password: 'secret' }).split(';', 1)[0];
  currentTime += 60 * 60 * 1000;
  assert.equal(auth.isAuthenticated(renewed), false);
});
