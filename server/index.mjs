import { createServer } from 'node:http';
import { isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAdminAuth } from './admin-auth.mjs';
import { handleAdminRequest } from './admin-routes.mjs';
import { createRegistrationStore } from './registration-store.mjs';
import { validateRegistration } from './validate-registration.mjs';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? 3000);
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:8000';
const databasePath = process.env.REGISTRATION_DB_PATH ?? fileURLToPath(new URL('./data/registrations.sqlite', import.meta.url));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

let parsedOrigin;
try {
  parsedOrigin = new URL(frontendOrigin);
} catch {
  throw new Error('FRONTEND_ORIGIN must be a valid local HTTP origin');
}
if (parsedOrigin.origin !== frontendOrigin || parsedOrigin.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(parsedOrigin.hostname)) {
  throw new Error('FRONTEND_ORIGIN must be a local HTTP origin');
}
if (!databasePath || !isAbsolute(databasePath)) {
  throw new Error('REGISTRATION_DB_PATH must be an absolute path');
}

const registrations = createRegistrationStore(databasePath);
const adminAuth = createAdminAuth({
  username: process.env.ADMIN_USERNAME,
  password: process.env.ADMIN_PASSWORD,
});

function sendJson(response, status, body, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 16_384) {
      return { error: 'payload_too_large' };
    }
  }
  try {
    return { value: JSON.parse(body) };
  } catch {
    return { error: 'invalid_json' };
  }
}

const server = createServer(async (request, response) => {
  const origin = request.headers.origin;
  if (origin && origin !== frontendOrigin) {
    sendJson(response, 403, { code: 'origin_not_allowed', message: '此來源不可使用 API。' });
    return;
  }

  const corsHeaders = origin === frontendOrigin
    ? { 'Access-Control-Allow-Origin': frontendOrigin, Vary: 'Origin' }
    : {};
  let path;
  try {
    path = new URL(request.url, `http://${host}:${port}`).pathname;
  } catch {
    sendJson(response, 400, { code: 'invalid_url', message: '請求網址無效。' }, corsHeaders);
    return;
  }

  if (path.startsWith('/api/admin/')) {
    await handleAdminRequest(request, response, {
      path, origin, frontendOrigin, corsHeaders, auth: adminAuth, registrations, sendJson, readJson,
    });
    return;
  }

  if (path !== '/api/registrations') {
    sendJson(response, 404, { code: 'not_found', message: '找不到此 API。' }, corsHeaders);
    return;
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      ...corsHeaders,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    response.end();
    return;
  }

  if (request.method !== 'POST') {
    sendJson(response, 405, { code: 'method_not_allowed', message: '不支援此方法。' }, { ...corsHeaders, Allow: 'POST, OPTIONS' });
    return;
  }

  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    sendJson(response, 415, { code: 'unsupported_media_type', message: '請使用 JSON 格式。' }, corsHeaders);
    return;
  }

  try {
    const parsed = await readJson(request);
    if (parsed.error) {
      const tooLarge = parsed.error === 'payload_too_large';
      sendJson(response, tooLarge ? 413 : 400, {
        code: parsed.error,
        message: tooLarge ? '報名資料過大。' : 'JSON 格式無效。',
      }, corsHeaders);
      return;
    }

    const result = validateRegistration(parsed.value);
    if (result.error) {
      sendJson(response, 400, { code: 'invalid_registration', message: result.error }, corsHeaders);
      return;
    }

    const registration = registrations.add(result.value);
    sendJson(response, 201, registration, corsHeaders);
    process.stdout.write(`報名總筆數：${registrations.count()}\n`);
  } catch {
    sendJson(response, 500, { code: 'internal_error', message: '服務暫時無法處理報名。' }, corsHeaders);
  }
});

server.listen(port, host, () => {
  process.stdout.write(`報名 API 已啟動：http://${host}:${port}\n`);
});
