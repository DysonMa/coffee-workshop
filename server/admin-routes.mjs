export async function handleAdminRequest(request, response, {
  path, origin, frontendOrigin, corsHeaders, auth, registrations, sendJson, readJson,
}) {
  const allowedMethods = path === '/api/admin/registrations' ? 'GET, OPTIONS'
    : path === '/api/admin/login' || path === '/api/admin/logout' ? 'POST, OPTIONS' : null;
  const headers = origin === frontendOrigin
    ? { ...corsHeaders, 'Access-Control-Allow-Credentials': 'true' }
    : corsHeaders;

  if (!allowedMethods) {
    sendJson(response, 404, { code: 'not_found', message: '找不到此 API。' }, headers);
    return;
  }

  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      ...headers,
      'Access-Control-Allow-Methods': allowedMethods,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Cache-Control': 'no-store',
    });
    response.end();
    return;
  }

  if (!allowedMethods.split(', ').includes(request.method)) {
    sendJson(response, 405, { code: 'method_not_allowed', message: '不支援此方法。' }, { ...headers, Allow: allowedMethods });
    return;
  }

  if (!auth.enabled) {
    sendJson(response, 503, { code: 'admin_unavailable', message: '管理功能尚未設定。' }, headers);
    return;
  }

  if (path === '/api/admin/registrations') {
    if (!auth.isAuthenticated(request.headers.cookie)) {
      sendJson(response, 401, { code: 'unauthorized', message: '請先登入。' }, headers);
      return;
    }
    try {
      sendJson(response, 200, { registrations: registrations.list() }, headers);
    } catch {
      sendJson(response, 500, { code: 'internal_error', message: '服務暫時無法處理報名。' }, headers);
    }
    return;
  }

  if (origin !== frontendOrigin) {
    sendJson(response, 403, { code: 'origin_not_allowed', message: '此來源不可使用 API。' }, headers);
    return;
  }

  if (path === '/api/admin/logout') {
    if (!auth.isAuthenticated(request.headers.cookie)) {
      sendJson(response, 401, { code: 'unauthorized', message: '請先登入。' }, headers);
      return;
    }
    response.writeHead(204, {
      ...headers,
      'Cache-Control': 'no-store',
      'Set-Cookie': auth.logout(request.headers.cookie),
    });
    response.end();
    return;
  }

  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    sendJson(response, 415, { code: 'unsupported_media_type', message: '請使用 JSON 格式。' }, headers);
    return;
  }

  try {
    const parsed = await readJson(request);
    if (parsed.error) {
      const tooLarge = parsed.error === 'payload_too_large';
      sendJson(response, tooLarge ? 413 : 400, {
        code: parsed.error,
        message: tooLarge ? '登入資料過大。' : 'JSON 格式無效。',
      }, headers);
      return;
    }

    const cookie = auth.login(parsed.value, request.headers.cookie);
    if (!cookie) {
      sendJson(response, 401, { code: 'invalid_credentials', message: '帳號或密碼錯誤。' }, headers);
      return;
    }
    sendJson(response, 200, { authenticated: true }, { ...headers, 'Set-Cookie': cookie });
  } catch {
    sendJson(response, 500, { code: 'internal_error', message: '服務暫時無法處理登入。' }, headers);
  }
}
