const availableSessions = new Set(['session-01', 'session-02']);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: '請提供有效的報名資料。' };
  }

  const { name, email, sessionId } = input;
  if (typeof name !== 'string' || !name.trim()) {
    return { error: '請填寫姓名。' };
  }
  if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return { error: '請填寫有效的 Email。' };
  }
  if (typeof sessionId !== 'string' || !availableSessions.has(sessionId.trim())) {
    return { error: '請選擇可報名的場次。' };
  }

  return { value: { name: name.trim(), email: email.trim(), sessionId: sessionId.trim() } };
}
