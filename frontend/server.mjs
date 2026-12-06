import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.FRONTEND_PORT ?? 8000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('FRONTEND_PORT must be an integer between 1 and 65535');
}

const publicFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/script.js', ['script.js', 'text/javascript; charset=utf-8']],
  ['/admin.html', ['admin.html', 'text/html; charset=utf-8']],
  ['/admin.css', ['admin.css', 'text/css; charset=utf-8']],
  ['/admin.js', ['admin.js', 'text/javascript; charset=utf-8']],
]);

function getPublicFile(pathname) {
  if (publicFiles.has(pathname)) return publicFiles.get(pathname);
  if (!/^\/assets\/pictures\/[^/]+\.(png|jpe?g)$/.test(pathname)) return null;
  return [pathname.slice(1), pathname.endsWith('.png') ? 'image/png' : 'image/jpeg'];
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, `http://${host}:${port}`).pathname);
  } catch {
    response.writeHead(400);
    response.end();
    return;
  }

  const publicFile = getPublicFile(pathname);
  if (!publicFile) {
    response.writeHead(404);
    response.end();
    return;
  }

  try {
    const body = await readFile(resolve(root, publicFile[0]));
    response.writeHead(200, {
      'Content-Type': publicFile[1],
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404);
    response.end();
  }
});

server.listen(port, host, () => {
  process.stdout.write(`前端已啟動：http://localhost:${port}\n`);
});
