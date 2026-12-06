import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const cookieName = 'admin_session';
const sessionLifetimeMs = 60 * 60 * 1000;
const cookiePath = '/api/admin';

function digest(value) {
  return createHash('sha256').update(value).digest();
}

function tokenFromCookie(cookieHeader) {
  if (typeof cookieHeader !== 'string') return null;
  for (const part of cookieHeader.split(';')) {
    const [name, value] = part.trim().split('=', 2);
    if (name === cookieName && /^[A-Za-z0-9_-]{43}$/.test(value ?? '')) return value;
  }
  return null;
}

export function createAdminAuth({ username, password, now = Date.now }) {
  const enabled = typeof username === 'string' && username.length > 0
    && typeof password === 'string' && password.length > 0;
  const expectedUsername = enabled ? digest(username) : null;
  const expectedPassword = enabled ? digest(password) : null;
  const sessions = new Map();

  function isAuthenticated(cookieHeader) {
    const token = tokenFromCookie(cookieHeader);
    if (!token) return false;
    const expiresAt = sessions.get(token);
    if (expiresAt === undefined) return false;
    if (expiresAt <= now()) {
      sessions.delete(token);
      return false;
    }
    return true;
  }

  return {
    enabled,
    login(input, previousCookie) {
      if (!enabled || !input || typeof input !== 'object' || Array.isArray(input)
        || typeof input.username !== 'string' || typeof input.password !== 'string') return null;

      const usernameMatches = timingSafeEqual(digest(input.username), expectedUsername);
      const passwordMatches = timingSafeEqual(digest(input.password), expectedPassword);
      if (!usernameMatches || !passwordMatches) return null;

      const previousToken = tokenFromCookie(previousCookie);
      if (previousToken) sessions.delete(previousToken);
      for (const [token, expiresAt] of sessions) {
        if (expiresAt <= now()) sessions.delete(token);
      }

      const token = randomBytes(32).toString('base64url');
      sessions.set(token, now() + sessionLifetimeMs);
      return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=${cookiePath}; Max-Age=3600`;
    },
    isAuthenticated,
    logout(cookieHeader) {
      const token = tokenFromCookie(cookieHeader);
      if (token) sessions.delete(token);
      return `${cookieName}=; HttpOnly; SameSite=Strict; Path=${cookiePath}; Max-Age=0`;
    },
  };
}
