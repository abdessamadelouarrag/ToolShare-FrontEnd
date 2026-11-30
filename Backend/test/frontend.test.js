import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createApp} from '../server.js';

test('the combined server serves React pages and preserves API errors', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'toolshare-frontend-test-'));
  let server;
  t.after(async () => {
    if (server) await new Promise(resolve => server.close(resolve));
    assert.equal(path.dirname(path.resolve(directory)), path.resolve(tmpdir()));
    await rm(directory, {recursive: true, force: true});
  });
  const html = '<!doctype html><html><body><div id="root">ToolShare</div></body></html>';
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'index.html'), html);
  await writeFile(path.join(directory, 'assets', 'app.js'), 'console.log("ToolShare")');
  server = createApp({frontendDirectory: directory}).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  await t.test('root returns HTML rather than the JSON 404', async () => {
    const response = await fetch(base + '/');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.equal(await response.text(), html);
    assert.equal(response.headers.get('cache-control'), 'no-cache');
  });
  await t.test('direct React Router links return the application entry point', async () => {
    for (const route of ['/login', '/client', '/magasins/example']) {
      const response = await fetch(base + route, {headers: {Accept: 'text/html'}});
      assert.equal(response.status, 200, route);
      assert.equal(await response.text(), html);
    }
  });
  await t.test('compiled assets retain their content type', async () => {
    const response = await fetch(base + '/assets/app.js');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /javascript/);
    assert.equal(await response.text(), 'console.log("ToolShare")');
  });
  await t.test('API JSON and authentication are preserved', async () => {
    const response = await fetch(base + '/api');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {message: 'Welcome To ToolShare'});
    assert.equal((await fetch(base + '/api/materiels')).status, 401);
  });
  await t.test('missing API routes and assets are not replaced with HTML', async () => {
    for (const route of ['/api/unknown', '/assets/missing.js', '/missing.css', '/health/unknown']) {
      const response = await fetch(base + route);
      assert.equal(response.status, 404, route);
      assert.match(response.headers.get('content-type'), /application\/json/);
    }
  });
  await t.test('non-GET page requests do not fall through to React', async () => {
    assert.equal((await fetch(base + '/login', {method: 'POST'})).status, 404);
  });
});
