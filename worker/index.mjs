import { createAdminAuth } from './admin-auth.mjs';
import { readJson } from './read-json.mjs';
import { createRegistrationStore } from './registration-store.mjs';
import { validateRegistration } from '../server/validate-registration.mjs';

function json(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

function empty(status, headers = {}) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function isJson(request) {
  return /^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '');
}

async function adminRequest(request, path, origin, frontendOrigin, cors, auth, registrations) {
  const allowed = path === '/api/admin/registrations' ? 'GET, OPTIONS'
    : path === '/api/admin/login' || path === '/api/admin/logout' ? 'POST, OPTIONS' : null;
  const headers = origin === frontendOrigin ? { ...cors, 'Access-Control-Allow-Credentials': 'true' } : cors;

  if (!allowed) return json(404, { code: 'not_found', message: '找不到此 API。' }, headers);
  if (request.method === 'OPTIONS') {
    return empty(204, { ...headers, 'Access-Control-Allow-Methods': allowed, 'Access-Control-Allow-Headers': 'Content-Type, Authorization' });
  }
  if (!allowed.split(', ').includes(request.method)) {
    return json(405, { code: 'method_not_allowed', message: '不支援此方法。' }, { ...headers, Allow: allowed });
  }
  if (!auth.enabled) return json(503, { code: 'admin_unavailable', message: '管理功能尚未設定。' }, headers);

  if (path === '/api/admin/registrations') {
    try {
      if (!await auth.isAuthenticated(request.headers.get('cookie'), request.headers.get('authorization'))) {
        return json(401, { code: 'unauthorized', message: '請先登入。' }, headers);
      }
      return json(200, { registrations: await registrations.list() }, headers);
    } catch {
      return json(500, { code: 'internal_error', message: '服務暫時無法處理報名。' }, headers);
    }
  }

  if (origin !== frontendOrigin) {
    return json(403, { code: 'origin_not_allowed', message: '此來源不可使用 API。' }, headers);
  }

  if (path === '/api/admin/logout') {
    try {
      if (!await auth.isAuthenticated(request.headers.get('cookie'), request.headers.get('authorization'))) {
        return json(401, { code: 'unauthorized', message: '請先登入。' }, headers);
      }
      const cookie = await auth.logout(request.headers.get('cookie'), request.headers.get('authorization'));
      return empty(204, { ...headers, 'Set-Cookie': cookie });
    } catch {
      return json(500, { code: 'internal_error', message: '服務暫時無法處理登出。' }, headers);
    }
  }

  if (!isJson(request)) return json(415, { code: 'unsupported_media_type', message: '請使用 JSON 格式。' }, headers);
  try {
    const parsed = await readJson(request);
    if (parsed.error) {
      const tooLarge = parsed.error === 'payload_too_large';
      return json(tooLarge ? 413 : 400, {
        code: parsed.error,
        message: tooLarge ? '登入資料過大。' : 'JSON 格式無效。',
      }, headers);
    }
    const session = await auth.login(parsed.value, request.headers.get('cookie'));
    if (!session) return json(401, { code: 'invalid_credentials', message: '帳號或密碼錯誤。' }, headers);
    return json(200, { authenticated: true, token: session.token }, { ...headers, 'Set-Cookie': session.cookie });
  } catch {
    return json(500, { code: 'internal_error', message: '服務暫時無法處理登入。' }, headers);
  }
}

export default {
  async fetch(request, env) {
    const frontendOrigin = env.FRONTEND_ORIGIN;
    const origin = request.headers.get('origin');
    if (origin && origin !== frontendOrigin) {
      return json(403, { code: 'origin_not_allowed', message: '此來源不可使用 API。' });
    }
    const cors = origin === frontendOrigin
      ? { 'Access-Control-Allow-Origin': frontendOrigin, Vary: 'Origin' } : {};

    let path;
    try {
      path = new URL(request.url).pathname;
    } catch {
      return json(400, { code: 'invalid_url', message: '請求網址無效。' }, cors);
    }

    const registrations = createRegistrationStore(env.coffee_workshop);
    if (path.startsWith('/api/admin/')) {
      return adminRequest(request, path, origin, frontendOrigin, cors,
        createAdminAuth(env.coffee_workshop, {
          username: env.ADMIN_USERNAME,
          password: env.ADMIN_PASSWORD,
        }), registrations);
    }
    if (path !== '/api/registrations') {
      return json(404, { code: 'not_found', message: '找不到此 API。' }, cors);
    }
    if (request.method === 'OPTIONS') {
      return empty(204, { ...cors, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
    }
    if (request.method !== 'POST') {
      return json(405, { code: 'method_not_allowed', message: '不支援此方法。' }, { ...cors, Allow: 'POST, OPTIONS' });
    }
    if (!isJson(request)) return json(415, { code: 'unsupported_media_type', message: '請使用 JSON 格式。' }, cors);

    try {
      const parsed = await readJson(request);
      if (parsed.error) {
        const tooLarge = parsed.error === 'payload_too_large';
        return json(tooLarge ? 413 : 400, {
          code: parsed.error,
          message: tooLarge ? '報名資料過大。' : 'JSON 格式無效。',
        }, cors);
      }
      const result = validateRegistration(parsed.value);
      if (result.error) return json(400, { code: 'invalid_registration', message: result.error }, cors);
      return json(201, await registrations.add(result.value), cors);
    } catch {
      return json(500, { code: 'internal_error', message: '服務暫時無法處理報名。' }, cors);
    }
  },
};
