/* Pure helpers: formatting, parsing, weeks, the old text format, clean(), merge(), load(). */

// ---- formatting
test('fmt pads to HH:MM:SS and rounds', () => {
  eq(fmt(0), '00:00:00'); eq(fmt(3661), '01:01:01'); eq(fmt(86400), '24:00:00'); eq(fmt(59.6), '00:01:00');
});
test('hrs gives two decimals', () => { eq(hrs(5400), '1.50'); eq(hrs(0), '0.00'); eq(hrs(1500), '0.42'); });
test('fmtH shows whole numbers plain and others with two decimals', () => { eq(fmtH(6), '6 h'); eq(fmtH(2.5), '2.50 h'); });
test('esc escapes HTML characters', () => { eq(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;'); eq(esc(5), '5'); });
test('isoDay and parseDay round-trip', () => {
  eq(isoDay(new Date(2026, 10, 5)), '2026-11-05');
  const d = parseDay('2026-11-20'); eq([d.getFullYear(), d.getMonth(), d.getDate()], [2026, 10, 20]);
});
test('parseDay rejects bad input', () => { eq(parseDay(''), null); eq(parseDay(null), null); eq(parseDay('2026-1-2'), null); eq(parseDay('20/11/2026'), null); });
test('dm and showDay format dates', () => { eq(dm(new Date(2026, 0, 5)), '05/01'); eq(showDay('2026-11-20'), '20/11/26'); eq(showDay('nope'), ''); });
test('the fake clock is Friday 20 Nov 2026 15:00', () => { eq(isoDay(new Date()), '2026-11-20'); eq(new Date().getHours(), 15); });

// ---- time parsing and masking
test('parseTime accepts H:MM, HH:MM and HH:MM:SS', () => {
  eq(parseTime('00:25:00'), 1500); eq(parseTime('1:25'), 5100); eq(parseTime('01:25:30'), 5130);
  eq(parseTime('0:30'), 1800); eq(parseTime(' 00:10 '), 600); eq(parseTime('25:00:00'), 90000);
});
test('parseTime rejects bad input', () => {
  for (const bad of ['', 'abc', '00:60', '00:00:60', '12', '1:2', '00:25:', ':25', '00:25:00:00']) eq(parseTime(bad), null, JSON.stringify(bad));
});
test('maskTime inserts colons from digits', () => {
  eq(maskTime('003045'), '00:30:45'); eq(maskTime('0030'), '00:30'); eq(maskTime('0'), '0'); eq(maskTime('00'), '00');
  eq(maskTime('0030456789'), '00:30:45'); eq(maskTime('ab'), ''); eq(maskTime(''), '');
});
test('maskTime pads a single digit before a typed colon', () => { eq(maskTime('1:'), '01:'); eq(maskTime('1:5'), '01:5'); eq(maskTime('1:30:4'), '01:30:4'); });
test('maskTime keeps up as you type 00:25:00 key by key', () => {
  let v = ''; for (const c of '00:25:00') v = maskTime(v + c);
  eq(v, '00:25:00'); eq(parseTime(v), 1500);
});
test('maskTime drops a trailing colon after two digits (the seed becomes 00)', () => { eq(maskTime('00:'), '00'); });

// ---- weeks
test('a week runs Monday to Sunday', () => {
  const mon = weekOf('2026-11-16'), sun = weekOf('2026-11-22'), next = weekOf('2026-11-23');
  eq(mon.label, '16/11 - 22/11'); eq(sun.key, mon.key); ok(next.key > mon.key); eq(next.label, '23/11 - 29/11');
  eq(next.key - mon.key, 7 * 86400000, 'one week apart');
});
test('a week can cross the year boundary', () => { eq(weekOf('2026-12-31').label, '28/12 - 03/01'); eq(weekOf('2027-01-03').key, weekOf('2026-12-28').key); });
test('weekOf gives a hue and rejects invalid dates', () => { ok(HUES.includes(weekOf('2026-11-20').hue)); eq(weekOf('bad'), null); eq(weekOf(''), null); });
test('neighbouring weeks get different hues', () => { ok(weekOf('2026-11-16').hue !== weekOf('2026-11-23').hue); });

test('stampOf: range ends at the end time, flat counts from midnight, invalid date is -Infinity', () => {
  const day = new Date(2026, 10, 20).getTime() / 1000;
  eq(stampOf(E('a', '2026-11-20', 0, 3600)), day + 3600);
  eq(stampOf(F('a', '2026-11-20', 900)), day);
  eq(stampOf({ date: '', start: 0, end: 5 }), -Infinity);
});

// ---- old text format
const LEGACY = `20/11/2026
Task 1 DEV-1
Task 1 - 09:00:00 -> 10:30:00
Other: 23:00:00 -> 01:00:00
this line means nothing
`;
test('parseLegacy reads dates, aliases and entries', () => {
  const r = parseLegacy(LEGACY);
  eq(r.entries.length, 2); eq(r.ignored, 1);
  eq(r.entries[0].date, '2026-11-20'); eq([r.entries[0].start, r.entries[0].end], [32400, 37800]);
  const t = r.tasks.find(x => x.key === 'DEV-1'); ok(t, 'alias becomes the key'); eq(t.id, 'DEV-1'); eq(t.name, 'Task 1');
});
test('parseLegacy: an entry that ends before it starts runs past midnight', () => { const r = parseLegacy(LEGACY); eq(r.entries[1].end, 25 * 3600); });
test('parseLegacy: two-digit and missing years', () => {
  eq(parseLegacy('20/11/26\nA 00:00:00 -> 01:00:00').entries[0].date, '2026-11-20');
  eq(parseLegacy('5/3\nA 00:00:00 -> 01:00:00').entries[0].date, '2026-03-05', 'defaults to the current year');
});
test('parseLegacy: entries before any date get an empty date', () => { eq(parseLegacy('A 00:00:00 -> 01:00:00').entries[0].date, ''); });

// ---- clean
test('clean gives a default type when there are none', () => {
  const s = clean({}); eq(s.types.length, 1); eq(s.types[0].name, 'Standard'); eq(s.types[0].max, 6); eq(s.types[0].compute, false);
});
test('clean drops bad and duplicate types and trims names', () => {
  const s = clean({ types: [{ id: 'a', name: '  X ', max: 4 }, { id: 'a', name: 'dup', max: 4 }, { id: 'b', name: '', max: 4 }, { id: 'c', name: 'Y', max: 0 }, { id: 'd', name: 'Z', max: 'x' }, null] });
  eq(s.types.map(t => t.name), ['X']);
});
test('clean keeps the compute flag only when it is true', () => {
  const s = clean({ types: [{ id: 'a', name: 'A', max: 1, compute: true }, { id: 'b', name: 'B', max: 1, compute: 'yes' }, { id: 'c', name: 'C', max: 1 }] });
  eq(s.types.map(t => t.compute), [true, false, false]);
});
test('clean keeps a type with no max as null and still drops an invalid one', () => {
  const s = clean({ types: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', max: null }, { id: 'c', name: 'C', max: '' }, { id: 'd', name: 'D', max: 0 }, { id: 'e', name: 'E', max: 2 }] });
  eq(s.types.map(t => [t.id, t.max]), [['a', null], ['b', null], ['c', null], ['e', 2]]);
});
test('clean drops duplicate tasks and falls back to the first type', () => {
  const s = clean({ types: [T1, T2], tasks: [task('a', { typeId: 't2' }), task('a'), task('b', { typeId: 'gone' })] });
  eq(s.tasks.map(t => t.key), ['a', 'b']); eq(s.tasks[1].typeId, 't1');
});
test('clean uses the id as key when a task has no key, and names untitled tasks', () => {
  const s = clean({ tasks: [{ id: 'X-1' }] }); eq(s.tasks[0].key, 'X-1'); eq(s.tasks[0].name, 'X-1');
});
test('clean drops invalid entries', () => {
  const s = clean({ tasks: [task('a')], entries: [E('a', '2026-11-20', 10, 5), E('a', '2026-11-20', NaN, 5), { taskId: 5, start: 0, end: 1 }, null, E('a', '2026-11-20', 0, 60)] });
  eq(s.entries.length, 1);
});
test('clean normalises a flat entry to start 0 and drops an empty one', () => {
  const s = clean({ tasks: [task('a')], entries: [{ taskId: 'a', date: '2026-11-20', start: 5, end: 15, compute: true }, { taskId: 'a', date: '2026-11-20', start: 5, end: 5, compute: true }] });
  eq(s.entries.length, 1); eq([s.entries[0].start, s.entries[0].end, s.entries[0].compute], [0, 10, true]);
});
test('clean creates a task for an orphan entry and blanks a bad date', () => {
  const s = clean({ entries: [E('ghost', 'not-a-date', 0, 60)] });
  eq(s.tasks.map(t => t.key), ['ghost']); eq(s.entries[0].date, '');
});
test('clean turns old submittedAt/reviewedAt into history', () => {
  const at = '2026-11-18T12:00:00.000Z';
  const s = clean({ tasks: [{ key: 'a', submittedAt: at, reviewedAt: at }] });
  eq(s.tasks[0].log.map(l => l.kind + ':' + l.action), ['submitted:marked', 'reviewed:marked']);
});
test('clean filters invalid history events', () => {
  const at = '2026-11-18T12:00:00.000Z';
  const s = clean({ tasks: [{ key: 'a', log: [{ kind: 'submitted', action: 'marked', at }, { kind: 'bogus', action: 'marked', at }, { kind: 'reviewed', action: 'nope', at }, { kind: 'reviewed', action: 'cleared', at: 'x' }] }] });
  eq(s.tasks[0].log.length, 1);
});

// ---- merge
test('merge adds new tasks and entries', () => {
  reset({ tasks: [task('a')], entries: [E('a', '2026-11-20', 0, 60)] });
  const r = merge({ types: [T1], tasks: [task('a'), task('b')], entries: [E('a', '2026-11-20', 0, 60), E('b', '2026-11-20', 0, 120)] });
  eq([r.addedTasks, r.addedEntries, r.skipped], [1, 1, 1]); eq(state.tasks.length, 2); eq(state.entries.length, 2);
});
test('merge: a second import adds nothing', () => {
  const incoming = () => ({ types: [T1], tasks: [task('b')], entries: [E('b', '2026-11-20', 0, 120), F('b', '2026-11-20', 900)] });
  merge(incoming()); const r = merge(incoming());
  eq([r.addedTasks, r.addedEntries, r.skipped], [0, 0, 2]);
});
test('merge keeps two identical flat entries from one file, and still dedupes on re-import', () => {
  const incoming = () => ({ types: [T1], tasks: [task('b')], entries: [{ ...F('b', '2026-11-20', 900), uid: 'u1' }, { ...F('b', '2026-11-20', 900), uid: 'u2' }] });
  eq(merge(incoming()).addedEntries, 2); eq(merge(incoming()).addedEntries, 0);
});
test('merge matches a type by name and maps the imported tasks to it', () => {
  reset({ types: [{ id: 'mine', name: 'Std', max: 6, compute: true }] });
  const r = merge({ types: [{ id: 'theirs', name: 'std', max: 6 }], tasks: [task('b', { typeId: 'theirs' })], entries: [] });
  eq(r.addedTypes, 0); eq(state.tasks[0].typeId, 'mine');
});
test('merge adds a type it does not know', () => {
  const r = merge({ types: [{ id: 'new', name: 'Brand new', max: 3 }], tasks: [], entries: [] });
  eq(r.addedTypes, 1); ok(state.types.some(t => t.name === 'Brand new'));
});
test('merge: old text imports give new tasks the first type', () => {
  merge(parseLegacy('20/11/2026\nX 00:00:00 -> 01:00:00'));
  eq(state.tasks[0].typeId, state.types[0].id);
});
test('merge keeps an existing stamp and unions the history', () => {
  const at = '2026-11-18T12:00:00.000Z', at2 = '2026-11-19T12:00:00.000Z';
  reset({ tasks: [task('a', { submittedAt: at, log: [{ kind: 'submitted', action: 'marked', at }] })] });
  const r = merge({ types: [T1], tasks: [task('a', { submittedAt: at2, reviewedAt: at2, log: [{ kind: 'submitted', action: 'marked', at }, { kind: 'reviewed', action: 'marked', at: at2 }] })], entries: [] });
  eq(state.tasks[0].submittedAt, at); eq(state.tasks[0].reviewedAt, at2); eq(r.addedLog, 1); eq(state.tasks[0].log.length, 2);
});
test('merge matches an existing task by its shown id', () => {
  reset({ tasks: [task('k1', { id: 'DEV-1' })] });
  merge({ types: [T1], tasks: [task('other', { id: 'DEV-1' })], entries: [E('other', '2026-11-20', 0, 60)] });
  eq(state.tasks.length, 1); eq(state.entries[0].taskId, 'k1');
});

// ---- load / persist
test('load reads saved state', () => {
  localStorage.setItem(KEY, JSON.stringify({ types: [T1], tasks: [task('a')], entries: [E('a', '2026-11-20', 0, 60)] }));
  eq(load().entries.length, 1);
});
test('load falls back to defaults on corrupt JSON', () => { localStorage.setItem(KEY, '{nope'); eq(load().tasks.length, 0); eq(load().types[0].name, 'Standard'); });
test('load migrates the legacy text key', () => {
  localStorage.removeItem(KEY); localStorage.setItem(LEGACY_KEY, '20/11/2026\nX 00:00:00 -> 01:00:00');
  const s = load(); eq(s.entries.length, 1); eq(s.tasks[0].name, 'X');
});
test('persist writes state that load reads back', () => {
  state = clean({ types: [T1], tasks: [task('a')], entries: [F('a', '2026-11-20', 600)] }); persist();
  eq(load().entries[0].compute, true);
});
