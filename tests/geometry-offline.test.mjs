import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import test from 'node:test';

const html = readFileSync(new URL('../public/simulations/studio-geo.html', import.meta.url), 'utf8');

test('geometry scripts parse as HTML script blocks and include one board snapshot handler', () => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)];
  assert.ok(scripts.length > 0);
  for (const [, source] of scripts) new Script(source);
  assert.equal(html.split('omniGeometrySnapshot').length - 1, 1);
});

test('geometry tools ship their icon font inside the offline document', () => {
  const font = html.match(/data:font\/woff2;base64,([a-zA-Z0-9+/=]+)/);
  assert.ok(font);
  assert.equal(Buffer.from(font[1], 'base64').toString('ascii', 0, 4), 'wOF2');
});
