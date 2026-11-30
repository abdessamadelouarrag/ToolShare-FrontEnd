import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

const base = process.env.TOOLSHARE_URL || 'http://127.0.0.1:10000';
const request = route => fetch(new URL(route, base), {signal: AbortSignal.timeout(5000)});
let healthy = false;
for (let attempt = 0; attempt < 30; attempt++) {
  try {
    const response = await request('/health');
    if (response.ok && (await response.json()).database === 'connected') {
      healthy = true;
      break;
    }
  } catch {
    // The container may still be starting or initializing database indexes.
  }
  await delay(2000);
}
assert.ok(healthy, 'Application did not become healthy with MongoDB connected');

const home = await request('/');
assert.equal(home.status, 200);
assert.match(home.headers.get('content-type'), /text\/html/);
const html = await home.text();
assert.match(html, /id="root"/);
const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].map(match => match[1]);
assert.ok(assets.some(asset => asset.endsWith('.js')), 'Compiled React JavaScript is missing');
for (const asset of assets) {
  const response = await request(asset);
  assert.equal(response.status, 200, asset);
  assert.match(response.headers.get('content-type'), asset.endsWith('.css') ? /text\/css/ : /javascript/);
}
for (const route of ['/login', '/client', '/magasins/example']) {
  const response = await request(route);
  assert.equal(response.status, 200, route);
  assert.equal(await response.text(), html, route);
}
const installation = await request('/api/installation/status');
assert.equal(installation.status, 200);
assert.equal(typeof (await installation.json()).installe, 'boolean');
assert.equal((await request('/api/materiels')).status, 401);
for (const route of ['/api/unknown', '/assets/missing.js']) {
  const response = await request(route);
  assert.equal(response.status, 404, route);
  assert.match(response.headers.get('content-type'), /application\/json/);
}
console.log('Combined application passed: HTML, compiled assets, React Router reloads, API protection, JSON 404s and MongoDB health.');
