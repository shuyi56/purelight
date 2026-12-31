// Opens one page in a real browser and fails on a script error, a missing file, or a page that never gets ready.
// node tests/open.mjs home|garden|paris|tracer        PICTURE=file.png keeps a picture
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), LIMIT = 105e3;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const PAGES = {
  home: { url: '/', ready: () => document.links.length >= 2 && [...document.images].every(i => i.complete && i.naturalWidth) },
  // the garden asks for these two and goes on without them where a land has none
  garden: { url: '/examples/garden/#watergarden', ready: () => document.getElementById('load').hidden, may: /\/lands\/\w+\/(trees\.bin(\.png)?|rock3-\w+\.webp)$/ },
  paris: { url: '/examples/paris/#paris', ready: () => !!window.OPENING && !!window.CATHEDRAL?.model && document.getElementById('cover').hidden },
  // the ray tracer alone, on an empty page that stands where the garden stands
  tracer: { url: '/examples/garden/', empty: true, ready: async () => {
    if (!navigator.gpu) throw Error('this browser has no WebGPU');
    const { CORE } = await import('/core/tracer/core.js'); await CORE.open('arccoast');
    if (!CORE.eye || CORE.eye.errors.length) throw Error(CORE.why || CORE.eye.errors[0]); return true; } },
};
const name = process.argv[2], page = PAGES[name];
if (!page) { console.error('which page? ' + Object.keys(PAGES).join(', ')); process.exit(2); }

const server = createServer(async (q, r) => {
  try {
    const path = decodeURIComponent(q.url.split('?')[0]);
    if (page.empty && path === page.url) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<script src="/core/paris/bytes.js"></script><script>self.BYTES=bytes</script>'); }
    const file = normalize(join(root, path.endsWith('/') ? path + 'index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('outside');
    const body = await readFile(file); r.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }); r.end(body);
  } catch { r.writeHead(404); r.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const home = 'http://127.0.0.1:' + server.address().port, wrong = [], start = Date.now(), took = () => ((Date.now() - start) / 1000).toFixed(0) + ' s';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(page.empty ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : [])] });
// a small window: without a graphics chip every dot is drawn by the processor, and the first pictures took half the time of the whole test
const tab = await browser.newPage({ viewport: { width: 240, height: 150 } });
tab.on('pageerror', e => wrong.push('script error: ' + (e.stack || e)));
tab.on('response', r => { if (r.url().startsWith(home) && r.status() >= 400 && !page.may?.test(r.url()) && !r.url().endsWith('/favicon.ico')) wrong.push('missing: ' + r.url().slice(home.length)); });
await tab.route(u => u.origin !== home && u.protocol.startsWith('http'), r => r.abort()); // fonts: the test needs no internet
let late, said = '';
// what the page says it is doing, with the time: a slow or stuck opening then names its own step
const watch = setInterval(async () => { const t = await tab.evaluate(() => { const at = e => e && !e.hidden ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 90) : ''; return at(document.getElementById('cover')) || at(document.getElementById('load')); }).catch(() => ''); if (t && t.replace(/[\d.]+/g, '') !== said) { said = t.replace(/[\d.]+/g, ''); console.log(`  ${took()}: ${t}`); } }, 1000);
try {
  await Promise.race([(async () => {
    await tab.goto(home + page.url, { waitUntil: 'commit', timeout: 30e3 });
    if (page.empty) await tab.evaluate(page.ready); else await tab.waitForFunction(page.ready, null, { timeout: LIMIT, polling: 500 });
    if (!page.empty) await new Promise(r => setTimeout(r, 3000)); // what goes wrong in the first pictures
  })(), new Promise((_, no) => { late = setTimeout(() => no(Error('not ready after ' + took())), LIMIT); })]);
} catch (e) { wrong.push(e.message); }
clearTimeout(late); clearInterval(watch);
const time = took();
if (process.env.PICTURE) await tab.screenshot({ path: process.env.PICTURE, timeout: 10e3 }).catch(() => console.log('no picture: the page was busy'));
console.log(`${name}: ${wrong.length ? 'FAILED' : 'opens'} after ${time}`); for (const w of new Set(wrong)) console.log('  ' + w);
process.exit(wrong.length ? 1 : 0);
