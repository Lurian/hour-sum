/* The New entry / Edit entry dialog. */
const TODAY = '2026-11-20';
const seedTask = (extra = {}) => reset({ tasks: [task('a', { name: 'Alpha' }), task('d', { name: 'Dev task', typeId: 't2' })], ...extra });
const fill = (o) => { for (const [id, v] of Object.entries(o)) type(id, v); };

test('opening a new entry shows today, start 00:00:00 and the last used task', () => {
  reset({ tasks: [task('a'), task('b')], entries: [E('b', '2026-11-19', 0, 3600)] });
  openEntry(null);
  eq($('eDate').value, TODAY); eq($('eStart').value, '00:00:00'); eq(eTask.value, 'b'); eq($('eTitle').textContent, 'New entry');
  dEntry.close();
});
test('a new entry starts where the last one of the same day ended', () => {
  seedTask({ entries: [E('a', TODAY, 0, 5400)] });
  openEntry(null); eq($('eStart').value, '01:30:00'); dEntry.close();
});
test('yesterday’s last end does not leak into today', () => {
  seedTask({ entries: [E('a', '2026-11-19', 0, 5400)] });
  openEntry(null); eq($('eStart').value, '00:00:00'); dEntry.close();
});
test('changing the date re-chains the start unless the start was typed', () => {
  seedTask({ entries: [E('a', '2026-11-19', 0, 5400)] });
  openEntry(null);
  $('eDate').value = '2026-11-19'; $('eDate').dispatchEvent(new Event('change')); eq($('eStart').value, '01:30:00');
  type('eStart', '02:00:00'); $('eDate').value = TODAY; $('eDate').dispatchEvent(new Event('change')); eq($('eStart').value, '02:00:00', 'typed start is kept');
  dEntry.close();
});
test('startFor ignores flat entries', () => {
  seedTask({ entries: [E('a', TODAY, 0, 3600), F('a', TODAY, 900)] });
  eq(startFor(TODAY), 3600);
});
test('range entry: saves start and end', () => {
  seedTask(); openEntry(null); fill({ eStart: '09:00:00', eEnd: '10:30:00' });
  ok(submitEntry()); eq(state.entries.length, 1); eq([state.entries[0].start, state.entries[0].end, state.entries[0].taskId], [32400, 37800, 'a']);
  ok(!dEntry.open, 'dialog closed'); eq(JSON.parse(localStorage.getItem(KEY)).entries.length, 1, 'persisted');
});
test('range entry: an end before the start runs past midnight', () => {
  seedTask(); openEntry(null); fill({ eStart: '23:00:00', eEnd: '01:00:00' });
  ok(submitEntry()); eq(state.entries[0].end, 25 * 3600);
});
test('range entry: validation messages and nothing saved', () => {
  seedTask(); openEntry(null);
  fill({ eStart: 'x', eEnd: '01:00:00' }); ok(!submitEntry()); eq(eErr.textContent, 'Start must look like 00:00:00.');
  fill({ eStart: '01:00:00', eEnd: '' }); ok(!submitEntry()); eq(eErr.textContent, 'End must look like 00:15:30.');
  fill({ eStart: '01:00:00', eEnd: '01:00:00' }); ok(!submitEntry()); eq(eErr.textContent, 'Start and end are the same.');
  $('eDate').value = ''; fill({ eStart: '01:00:00', eEnd: '02:00:00' }); ok(!submitEntry()); eq(eErr.textContent, 'Pick a date.');
  eq(state.entries.length, 0); dEntry.close();
});
test('the hint under the times shows hours and the next-day note', () => {
  seedTask(); openEntry(null);
  fill({ eStart: '09:00:00', eEnd: '10:30:00' }); eq($('eDur').textContent, '1.50 h · 01:30:00');
  fill({ eStart: '23:00:00', eEnd: '01:00:00' }); eq($('eDur').textContent, '2.00 h · ends the next day');
  dEntry.close();
});
test('a new task is created from the entry dialog', () => {
  seedTask(); openEntry(null); eTask.value = '__new__'; eTask.dispatchEvent(new Event('change'));
  ok(!eNew.hidden); fill({ eNewName: 'Brand new', eNewId: 'B-1', eStart: '00:00:00', eEnd: '00:30:00' });
  ok(submitEntry()); const t = state.tasks.find(x => x.name === 'Brand new'); ok(t); eq(t.id, 'B-1'); eq(state.entries[0].taskId, t.key);
});
test('a new task needs a name and a unique id', () => {
  seedTask({ tasks: [task('a', { id: 'A-1' })] }); openEntry(null); eTask.value = '__new__'; eTask.dispatchEvent(new Event('change'));
  fill({ eStart: '00:00:00', eEnd: '00:30:00' }); ok(!submitEntry()); eq(eErr.textContent, 'Give the new task a name.');
  fill({ eNewName: 'N', eNewId: 'A-1' }); ok(!submitEntry()); ok(/already exists/.test(eErr.textContent)); dEntry.close();
});
test('the task list follows the activity type and hides submitted tasks', () => {
  reset({ tasks: [task('a'), task('b', { submittedAt: '2026-11-01T00:00:00.000Z' }), task('d', { typeId: 't2' })] });
  openEntry(null); $('eType').value = 't1'; $('eType').dispatchEvent(new Event('change'));
  eq([...eTask.options].map(o => o.value), ['a', '__new__']);
  $('eType').value = 't2'; $('eType').dispatchEvent(new Event('change')); eq([...eTask.options].map(o => o.value), ['d', '__new__']);
  dEntry.close();
});

// ---- compute (flat) time
test('compute mode is offered only for types that allow it', () => {
  seedTask(); openEntry(null); eTask.value = 'a'; eTask.dispatchEvent(new Event('change'));
  ok(!$('eMode').hidden, 'Std allows compute'); eTask.value = '__new__'; $('eType').value = 't2'; $('eType').dispatchEvent(new Event('change'));
  ok($('eMode').hidden, 'Dev does not'); dEntry.close();
});
test('flat mode opens with 00: typed and a quiet hint', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]');
  eq($('eDurIn').value, '00:'); ok(!$('eFlat').hidden); ok($('eRange').hidden); eq($('eDur').textContent, ''); dEntry.close();
});
test('flat hint: quiet for 00: and 00, format error for junk, hours for a valid time', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]');
  for (const v of ['00:', '00', '']) { type('eDurIn', v); eq($('eDur').textContent, '', JSON.stringify(v)); }
  type('eDurIn', '0025'); eq($('eDurIn').value, '00:25'); eq($('eDur').textContent, '0.42 h · 00:25:00 added flat');
  type('eDurIn', '1:99'); eq($('eDur').textContent, 'Use the format 00:00:00.'); dEntry.close();
});
test('flat entry saves as start 0, end seconds, compute true', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]'); type('eDurIn', '002500');
  ok(submitEntry()); eq(state.entries[0], { ...state.entries[0], start: 0, end: 1500, compute: true });
});
test('flat entry rejects 00: , zero and junk', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]');
  ok(!submitEntry()); eq(eErr.textContent, 'Compute time must look like 00:00:00.');
  type('eDurIn', '00:00:00'); ok(!submitEntry()); eq(eErr.textContent, 'Compute time must be above zero.');
  eq(state.entries.length, 0); dEntry.close();
});
test('a flat entry does not move the chained start', () => {
  seedTask({ entries: [E('a', TODAY, 0, 3600)] }); openEntry(null); click('#eMode [data-mode=flat]'); type('eDurIn', '002500'); submitEntry();
  openEntry(null); eq($('eStart').value, '01:00:00'); dEntry.close();
});
test('switching back to range hides the flat field', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]'); click('#eMode [data-mode=range]');
  ok($('eFlat').hidden); ok(!$('eRange').hidden); dEntry.close();
});
test('picking a clock-only task forces range mode', () => {
  seedTask(); openEntry(null); click('#eMode [data-mode=flat]'); $('eType').value = 't2'; $('eType').dispatchEvent(new Event('change'));
  eq(entryMode, 'range'); ok(!$('eRange').hidden); dEntry.close();
});

// ---- editing
test('editing a range entry prefills it and saves in place', () => {
  seedTask({ entries: [E('a', TODAY, 0, 3600, 'u1'), E('a', TODAY, 3600, 7200, 'u2')] });
  openEntry(state.entries[0]); eq($('eTitle').textContent, 'Edit entry'); eq([$('eStart').value, $('eEnd').value], ['00:00:00', '01:00:00']);
  type('eEnd', '00:30:00'); ok(submitEntry()); eq(state.entries.map(e => e.uid), ['u1', 'u2'], 'keeps its slot'); eq(state.entries[0].end, 1800);
});
test('editing a flat entry opens in flat mode with its time', () => {
  seedTask({ entries: [F('a', TODAY, 5400, 'f1')] }); openEntry(state.entries[0]);
  eq(entryMode, 'flat'); eq($('eDurIn').value, '01:30:00'); type('eDurIn', '002000'); ok(submitEntry());
  eq(state.entries[0].end, 1200); ok(state.entries[0].compute); eq(state.entries.length, 1);
});
test('a flat entry stays flat only on its own task', () => {
  seedTask({ entries: [F('a', TODAY, 900, 'f1')] }); openEntry(state.entries[0]);
  eTask.value = '__new__'; $('eType').value = 't2'; $('eType').dispatchEvent(new Event('change'));
  ok(!computeAllowed()); dEntry.close();
});
test('turning a flat entry into a range entry removes the flag', () => {
  seedTask({ entries: [F('a', TODAY, 900, 'f1')] }); openEntry(state.entries[0]); click('#eMode [data-mode=range]');
  fill({ eStart: '01:00:00', eEnd: '02:00:00' }); ok(submitEntry()); eq(state.entries[0].compute, undefined); eq(state.entries[0].end, 7200);
});
