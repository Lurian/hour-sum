// Runs every tests/*.test.js inside index.html in headless Chrome. No dependencies.
// Usage: node tests/run.js [filter]      CHROME=/path/to/chrome overrides the browser.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const chrome = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => fs.existsSync(p));
if (!chrome) { console.error('Chrome not found. Set CHROME=/path/to/chrome.'); process.exit(2); }

const app = fs.readFileSync(process.env.APP || path.join(root, 'index.html'), 'utf8');
const clock = fs.readFileSync(path.join(__dirname, 'clock.js'), 'utf8');
const harness = fs.readFileSync(path.join(__dirname, 'harness.js'), 'utf8');
const filter = process.argv[2] || '';
const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.test.js') && f.includes(filter)).sort();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hour-sum-tests-'));

let pass = 0, fail = 0;
for (const f of files) {
  const test = fs.readFileSync(path.join(__dirname, f), 'utf8');
  const page = app.replace('<script>', `<script>${clock}</script><script>`).replace('</body>', `<script>${harness}</script><script>${test}</script></body>`);
  const file = path.join(tmp, f.replace('.js', '.html'));
  fs.writeFileSync(file, page);
  const r = spawnSync(chrome, [
    '--headless=new', '--disable-gpu', '--virtual-time-budget=20000', ...(process.env.CI ? ['--no-sandbox'] : []), // CI runners cannot use Chrome's sandbox
    `--user-data-dir=${path.join(tmp, 'profile-' + f)}`, '--dump-dom', 'file://' + file,
  ], { env: { ...process.env, TZ: 'America/Sao_Paulo' }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const m = /<title>([\s\S]*?)<\/title>/.exec(r.stdout || '');
  let results;
  try { results = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')); } catch (e) { results = null; }
  console.log(`\n${f}`);
  if (!results) { console.log('  FAIL could not read results (page error)'); fail++; continue; }
  for (const t of results) {
    if (t.ok) { pass++; console.log(`  ok   ${t.name}`); } else { fail++; console.log(`  FAIL ${t.name}\n       ${t.error}`); }
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
