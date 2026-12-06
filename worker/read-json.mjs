export async function readJson(request) {
  const reader = request.body?.getReader();
  if (!reader) return { error: 'invalid_json' };
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let body = '';
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16_384) {
        await reader.cancel();
        return { error: 'payload_too_large' };
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    return { value: JSON.parse(body) };
  } catch {
    return { error: 'invalid_json' };
  }
}
