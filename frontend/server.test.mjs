import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';

test('Node frontend serves page assets without exposing project files', async () => {
  const port = 30_000 + Math.floor(Math.random() * 20_000);
  const child = spawn(process.execPath, ['frontend/server.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, FRONTEND_PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let startupError = '';
  child.stderr.on('data', (chunk) => { startupError += chunk.toString(); });

  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Frontend startup timed out')), 5_000);
      child.stdout.on('data', (chunk) => {
        if (chunk.toString().includes('前端已啟動')) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.on('error', reject);
      child.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Frontend exited during startup: ${code}\n${startupError}`));
      });
    });

    const base = `http://127.0.0.1:${port}`;
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    assert.match(await page.text(), /Coffee Journey Studio/);

    for (const [path, type] of [
      ['/styles.css', 'text/css'],
      ['/script.js', 'text/javascript'],
      ['/admin.html', 'text/html'],
      ['/admin.css', 'text/css'],
      ['/admin.js', 'text/javascript'],
      ['/assets/pictures/hero_banner_01.png', 'image/png'],
      ['/assets/pictures/咖啡成品_01.jpeg', 'image/jpeg'],
    ]) {
      const response = await fetch(`${base}${path}`);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), new RegExp(type));
    }

    for (const path of ['/AGENTS.md', '/README.md', '/server/index.mjs', '/server/data/registrations.sqlite', '/.env', '/.env.example', '/openspec/config.yaml', '/assets/content.md']) {
      assert.equal((await fetch(`${base}${path}`)).status, 404, path);
    }
    assert.equal((await fetch(`${base}/index.html`, { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'exit');
      child.kill();
      await closed;
    }
  }
});
