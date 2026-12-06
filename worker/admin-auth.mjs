const cookieName = 'admin_session';
const cookiePath = '/api/admin';
const sessionLifetimeMs = 60 * 60 * 1000;
const encoder = new TextEncoder();

async function digest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}

async function digestHex(value) {
  return Array.from(await digest(value), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function sameBytes(left, right) {
  let difference = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    difference |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return difference === 0;
}

function tokenFromCookie(header) {
  if (typeof header !== 'string') return null;
  for (const part of header.split(';')) {
    const [name, value] = part.trim().split('=', 2);
    if (name === cookieName && /^[A-Za-z0-9_-]{43}$/.test(value ?? '')) return value;
  }
  return null;
}

function tokenFromAuthorization(header) {
  if (typeof header !== 'string') return null;
  const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header);
  return match?.[1] ?? null;
}

function requestToken(cookieHeader, authorizationHeader) {
  return tokenFromAuthorization(authorizationHeader) ?? tokenFromCookie(cookieHeader);
}

function cookie(value, maxAge) {
  return `${cookieName}=${value}; Secure; HttpOnly; SameSite=None; Path=${cookiePath}; Max-Age=${maxAge}`;
}

export function createAdminAuth(database, { username, password }) {
  const enabled = typeof username === 'string' && username.length > 0
    && typeof password === 'string' && password.length > 0;

  return {
    enabled,
    async login(input, previousCookie) {
      if (!enabled || !input || typeof input !== 'object' || Array.isArray(input)
        || typeof input.username !== 'string' || typeof input.password !== 'string') return null;

      const [givenUsername, expectedUsername, givenPassword, expectedPassword] = await Promise.all([
        digest(input.username), digest(username), digest(input.password), digest(password),
      ]);
      if (!sameBytes(givenUsername, expectedUsername) || !sameBytes(givenPassword, expectedPassword)) return null;

      const previous = tokenFromCookie(previousCookie);
      if (previous) {
        await database.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await digestHex(previous)).run();
      }
      await database.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').bind(Date.now()).run();
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const token = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      await database.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)')
        .bind(await digestHex(token), Date.now() + sessionLifetimeMs).run();
      return { cookie: cookie(token, 3600), token };
    },
    async isAuthenticated(cookieHeader, authorizationHeader) {
      const token = requestToken(cookieHeader, authorizationHeader);
      if (!token) return false;
      const session = await database.prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ? LIMIT 1')
        .bind(await digestHex(token)).first();
      return Number.isFinite(session?.expires_at) && session.expires_at > Date.now();
    },
    async logout(cookieHeader, authorizationHeader) {
      const token = requestToken(cookieHeader, authorizationHeader);
      if (token) {
        await database.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await digestHex(token)).run();
      }
      return cookie('', 0);
    },
  };
}
