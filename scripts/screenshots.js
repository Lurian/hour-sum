// Regenerates docs/img/*.png from made-up demo data (headless Chrome, fixed clock).
// Usage: node scripts/screenshots.js        CHROME=/path/to/chrome overrides the browser.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const chrome = process.env.CHROME || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
if (!chrome) { console.error('Chrome not found. Set CHROME=/path/to/chrome.'); process.exit(2); }

const H = 3600;
const types = [
  { id: 'dev', name: 'Development', max: 6, compute: true, completion: 0, hourly: [{ hours: 1, rate: 30 }, { hours: null, rate: 25 }] },
  { id: 'design', name: 'Design', max: 4, compute: false, completion: 120, hourly: [] },
  { id: 'con', name: 'Consulting', max: 8, compute: true, completion: 0, hourly: [{ hours: 2, rate: 40 }, { hours: 3, rate: 30 }, { hours: null, rate: 25 }] },
];
const reward = id => { const t = types.find(x => x.id === id); return { completion: t.completion, hourly: t.hourly }; };
const task = (key, id, name, typeId, extra = {}) => ({ key, id, name, typeId, submittedAt: null, reviewedAt: null, log: [], reward: reward(typeId), reportedSecs: null, ...extra });
const tasks = [
  task('a', 'WEB-101', 'Checkout page redesign', 'design'),
  task('b', 'WEB-102', 'Fix login redirect bug', 'dev'),
  task('c', 'CON-7', 'API rate limit review', 'con', { submittedAt: '2026-11-13T17:00:00.000Z', reportedSecs: 5 * H }),
  task('d', '', 'Weekly planning', 'dev'),
  task('e', 'WEB-099', 'Invoice export', 'dev', { submittedAt: '2026-11-12T17:00:00.000Z', reviewedAt: '2026-11-14T10:00:00.000Z', reportedSecs: 3 * H }),
];
let n = 0;
const E = (taskId, date, start, end) => ({ uid: 'u' + ++n, taskId, date, start, end });
const F = (taskId, date, secs) => ({ uid: 'u' + ++n, taskId, date, start: 0, end: secs, compute: true });
const entries = [
  E('e', '2026-11-10', 9 * H, 12 * H), E('c', '2026-11-10', 13 * H, 16 * H), E('c', '2026-11-11', 9 * H, 12 * H),
  E('a', '2026-11-18', 9 * H, 11.5 * H), E('b', '2026-11-18', 13 * H, 14.5 * H), E('a', '2026-11-19', 9 * H, 10.4 * H),
  E('d', '2026-11-19', 11 * H, 11.75 * H), E('b', '2026-11-20', 9 * H, 10.5 * H), F('b', '2026-11-20', 25 * 60),
];
const state = { types, tasks, entries };

const clock = fs.readFileSync(path.join(root, 'tests', 'clock.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const seed = `localStorage.setItem('hour-sum-state', JSON.stringify(${JSON.stringify(state)}));`;
const shots = {
  overview: { size: '1280,900', js: "document.querySelector('details[data-task=b]').open = true;" },
  types: { size: '1280,900', js: 'openDrawer();' },
  submit: { size: '1280,900', js: "document.querySelector('[data-act=stamp][data-kind=submitted][data-task=b]').click();" },
  task: { size: '1280,900', js: "openTask(state.tasks.find(t => t.key === 'b'));" },
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hour-sum-shots-'));
fs.mkdirSync(path.join(root, 'docs', 'img'), { recursive: true });
for (const [name, { size, js }] of Object.entries(shots)) {
  const page = app.replace('<script>', `<script>${clock}${seed}</script><script>`).replace('</body>', `<script>window.addEventListener('load', () => { ${js} });</script></body>`);
  const file = path.join(tmp, name + '.html');
  fs.writeFileSync(file, page);
  const out = path.join(root, 'docs', 'img', name + '.png');
  const r = spawnSync(chrome, ['--headless=new', '--disable-gpu', ...(process.env.CI ? ['--no-sandbox'] : []), `--user-data-dir=${path.join(tmp, 'p-' + name)}`, `--window-size=${size}`, '--virtual-time-budget=5000', `--screenshot=${out}`, 'file://' + file], { env: { ...process.env, TZ: 'America/Sao_Paulo' }, encoding: 'utf8' });
  console.log(r.status === 0 && fs.existsSync(out) ? `ok   ${name}` : `FAIL ${name}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
