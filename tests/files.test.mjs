// Quick checks without a browser: node --test tests/files.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\0').filter(f => f && existsSync(join(root, f)));
const read = f => readFileSync(join(root, f), 'utf8');
const scripts = files.filter(f => f.startsWith('core/') && f.endsWith('.js'));
const pages = files.filter(f => f.endsWith('.html'));

test('every script parses', () => {
  assert.ok(scripts.length > 40, `only ${scripts.length} scripts found`);
  for (const f of scripts) {
    const module = f.startsWith('core/tracer/');
    execFileSync(process.execPath, [...(module ? ['--input-type=module'] : ['--input-type=commonjs']), '--check'], { input: read(f), stdio: ['pipe', 'pipe', 'pipe'] });
  }
});

test('every JSON file parses', () => {
  for (const f of files.filter(f => f.endsWith('.json'))) assert.doesNotThrow(() => JSON.parse(read(f)), f);
});

test('every file a page names is there', () => {
  let n = 0;
  for (const p of pages) for (const [, u] of read(p).matchAll(/<(?:script|link|img|a)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|data:|#)/.test(u)) continue;
    let at = join(root, dirname(p), u.split(/[?#]/)[0]);
    if (existsSync(at) && statSync(at).isDirectory()) at = join(at, 'index.html');
    assert.ok(existsSync(at), `${p} names ${u}`); n++;
  }
  assert.ok(n > 25, `only ${n} names found`);
});

test('every script that is loaded later is there', () => {
  const names = (f, dir, re) => { const l = [...read(f).matchAll(re)]; assert.ok(l.length, `no names in ${f}`); for (const [, u] of l) assert.ok(existsSync(join(root, dir, u)), `${f} loads ${u}`); };
  names('core/garden/world.js', 'core/garden', /script\('([^']+\.js)'\)/g);
  names('core/garden/sound.js', 'core/garden', /CODE\+'([^']+\.js)'/g);
  names('core/garden/view.js', 'core/garden', /new URL\('([^']+\.js)',CODE\)/g);
  names('core/paris/church.js', 'core/paris', /script\('([^']+\.js)'\)/g);
});

test('the files Paris waits for are there, at the size its cover counts by', () => {
  const list = JSON.parse(read('core/paris/opening.js').match(/const FILES = (\{[^}]*\})/)[1]);
  for (const [f, size] of Object.entries(list)) assert.equal(statSync(join(root, 'examples/paris', f)).size, size, f);
});

test('every land has its ground and its climate', () => {
  const lands = read('core/garden/world.js').match(/NAMES=\[([^\]]+)\]/)[1].match(/\w+/g);
  assert.equal(lands.length, 13);
  for (const l of lands) for (const f of ['pack.json', 'clim.json', 'near.jpg', 'far.jpg', 'light.png']) assert.ok(existsSync(join(root, 'examples/garden/lands', l, f)), `${l}/${f}`);
});

test('links between the documents lead somewhere', () => {
  for (const f of files.filter(f => f.endsWith('.md'))) for (const [, u] of read(f).matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(u)) continue;
    assert.ok(existsSync(join(root, dirname(f), decodeURI(u.split('#')[0]))), `${f} links to ${u}`);
  }
});
