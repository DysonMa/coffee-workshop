import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRegistration } from './validate-registration.mjs';

const validRegistration = {
  name: '測試使用者',
  email: 'test@example.com',
  sessionId: 'session-01',
};

test('accepts valid registration and trims fields', () => {
  assert.deepEqual(validateRegistration({
    name: ' 測試使用者 ',
    email: ' test@example.com ',
    sessionId: ' session-01 ',
  }), { value: validRegistration });
});

test('rejects missing name', () => {
  assert.deepEqual(validateRegistration({ email: validRegistration.email, sessionId: validRegistration.sessionId }),
    { error: '請填寫姓名。' });
});

test('rejects missing email', () => {
  assert.deepEqual(validateRegistration({ name: validRegistration.name, sessionId: validRegistration.sessionId }),
    { error: '請填寫有效的 Email。' });
});

test('rejects invalid email format', () => {
  assert.deepEqual(validateRegistration({ ...validRegistration, email: 'invalid-email' }),
    { error: '請填寫有效的 Email。' });
});
