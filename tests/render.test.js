/* What the page shows: cards, the progress bar, ordering, weeks, breadcrumb, stamps. */
const TODAY = '2026-11-20';
const TEAL = 'rgb(13, 148, 136)';

test('with no tasks the page shows the empty state', () => { ok(/No tasks yet/.test(out.textContent)); eq(side.innerHTML, ''); });

// ---- cards and limits
test('a card shows the total hours, the id and the type', () => {
  reset({ tasks: [task('a', { name: 'Alpha', id: 'A-1' })], entries: [E('a', TODAY, 0, 5400)] });
  const c = cardOf('a'); eq(c.querySelector('.total').textContent, '1.50h'); eq(c.querySelector('.tname').textContent, 'Alpha');
  ok(c.querySelector('.meta').textContent.includes('A-1') && c.querySelector('.meta').textContent.includes('Std'));
});
test('a card is normal below 5/6 of the limit, near from 5 h, over above 6 h', () => {
  reset({ tasks: [task('n'), task('w'), task('o'), task('x')], entries: [E('n', TODAY, 0, 4.9 * H), E('w', TODAY, 0, 5 * H), E('x', TODAY, 0, 6 * H), E('o', TODAY, 0, 6.5 * H)] });
  eq(['n', 'w', 'x', 'o'].map(k => ['warn', 'over'].find(c => cardOf(k).classList.contains(c)) || 'normal'), ['normal', 'warn', 'warn', 'over']);
});
test('near and over cards carry a pill; the limit follows the task type', () => {
  reset({ tasks: [task('d', { typeId: 't2' })], entries: [E('d', TODAY, 0, 3.5 * H)] });
  ok(cardOf('d').classList.contains('warn'), '3.5 h of a 4 h type is near'); ok(/near limit/.test(cardOf('d').textContent));
  reset({ tasks: [task('d', { typeId: 't2' })], entries: [E('d', TODAY, 0, 4.5 * H)] }); ok(/over limit/.test(cardOf('d').textContent));
});
test('the card counts entries and shows the last entry day', () => {
  reset({ tasks: [task('a')], entries: [E('a', '2026-11-18', 0, 60), E('a', TODAY, 0, 60)] });
  ok(/2 entries/.test(cardOf('a').textContent)); ok(/Last entry 20\/11\/26 · Fri/.test(cardOf('a').textContent));
});
test('a task without entries says so', () => { reset({ tasks: [task('a')] }); ok(/No entries yet/.test(out.textContent)); ok(/Nothing logged on this task yet/.test(cardOf('a').textContent)); });

// ---- ordering inside a card
test('details are ordered by input, last input first', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 10 * H, 11 * H), F('a', TODAY, 1500)] });
  eq(rowsOf('a'), ['+ 00:25:00 flat', '10:00:00 → 11:00:00']);
});
test('details: a clock entry added after a flat one is on top', () => {
  reset({ tasks: [task('a')], entries: [F('a', TODAY, 1500), E('a', TODAY, 0, H)] });
  eq(rowsOf('a'), ['00:00:00 → 01:00:00', '+ 00:25:00 flat']);
});
test('details: input order wins over the entry date', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H), E('a', '2026-11-10', 0, 2 * H)] });
  eq(rowsOf('a'), ['00:00:00 → 02:00:00', '00:00:00 → 01:00:00']);
});
test('adding an entry through the dialog puts it on top', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] }); openEntry(null); click('#eMode [data-mode=flat]'); type('eDurIn', '001000'); submitEntry();
  eq(rowsOf('a')[0], '+ 00:10:00 flat');
});
test('an edited entry keeps its place', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H, 'u1'), E('a', TODAY, H, 2 * H, 'u2')] });
  openEntry(state.entries[0]); type('eEnd', '00:30:00'); submitEntry();
  eq(rowsOf('a'), ['01:00:00 → 02:00:00', '00:00:00 → 00:30:00']);
});
test('flat rows carry the flat pill and the hours column', () => {
  reset({ tasks: [task('a')], entries: [F('a', TODAY, 5400)] });
  ok(cardOf('a').querySelector('tr .pill')); eq(cardOf('a').querySelector('tr .h').textContent, '1.50 h');
});

// ---- progress bar
test('bar: clock time only is one indigo segment sized to the limit', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, 3 * H)] });
  const b = barOf('a'); eq(b.length, 1); eq(b[0].flat, false); eq(Math.round(b[0].width), 50);
});
test('bar: flat time is teal', () => {
  reset({ tasks: [task('a')], entries: [F('a', TODAY, 3 * H)] });
  const b = barOf('a'); eq(b.length, 1); ok(b[0].flat); eq(b[0].color, TEAL);
});
test('bar: the tip shows the kind of the last input', () => {
  reset({ tasks: [task('a'), task('b')], entries: [E('a', TODAY, 0, H), F('a', TODAY, 1500), F('b', TODAY, 1500), E('b', TODAY, 0, H)] });
  eq(barOf('a').map(s => s.flat), [false, true]); eq(barOf('b').map(s => s.flat), [true, false]);
});
test('bar: segments follow input order and neighbours of the same kind merge', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, 1800), F('a', TODAY, 1500), E('a', TODAY, 0, 1800), E('a', TODAY, 0, 1800), F('a', TODAY, 600)] });
  eq(barOf('a').map(s => [s.flat, Math.round(s.width)]), [[false, 8], [true, 7], [false, 17], [true, 3]]);
});
test('bar: widths never pass 100% and the flat part stays teal when the card is near or over', () => {
  reset({ tasks: [task('w'), task('o')], entries: [E('w', TODAY, 0, 3 * H), F('w', TODAY, 2.5 * H), E('o', TODAY, 0, 5 * H), F('o', TODAY, 2 * H)] });
  for (const k of ['w', 'o']) { const b = barOf(k); ok(b.reduce((s, x) => s + x.width, 0) <= 100.0001, k + ' width'); eq(b[1].color, TEAL, k + ' flat colour'); ok(b[0].color !== TEAL, k + ' clock colour'); }
  eq(barOf('w')[0].color, 'rgb(245, 158, 11)'); eq(barOf('o')[0].color, 'rgb(220, 38, 38)');
});
test('bar: the tooltip splits clock and flat time', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H), F('a', TODAY, 1800)] });
  ok(/1\.00 h clock time \+ 0\.50 h flat/.test(cardOf('a').querySelector('.scale').title));
});

// ---- grouping by week, sidebar
test('tasks group under the week of their last entry, newest week first', () => {
  reset({ tasks: [task('old'), task('new')], entries: [E('old', '2026-11-10', 0, H), E('new', TODAY, 0, H)] });
  const heads = [...document.querySelectorAll('.wgroup .wh .badge')].map(b => b.textContent.trim());
  eq(heads, ['16/11 - 22/11', '09/11 - 15/11']);
  eq([...document.querySelectorAll('.wgroup')].map(g => g.querySelector('.tgrid details').dataset.task), ['new', 'old']);
});
test('the sidebar totals hours worked per week', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, 2 * H), F('a', '2026-11-18', 1800)] });
  const w = side.querySelector('.week'); ok(/2\.50 h/.test(w.querySelector('.met.tot').textContent)); ok(/2 entries/.test(w.textContent));
});
test('the weeks column can collapse to slim mode', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  click(side.querySelector('[data-act=toggle-side]')); sideCollapsed = true; render();
  ok(document.querySelector('.layout').classList.contains('slim')); ok(side.querySelector('.week.mini'));
});

// ---- breadcrumb
test('the breadcrumb chains today’s range entries and marks gaps', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H), E('a', TODAY, H, 2 * H), E('a', TODAY, 3 * H, 4 * H), E('a', '2026-11-19', 0, 5 * H)] });
  eq([...crumbs.querySelectorAll('.cr')].map(c => c.textContent), ['00:00:00', '01:00:00', '02:00:00', '03:00:00', '04:00:00']);
  eq(crumbs.querySelectorAll('.gp').length, 1); ok(crumbs.querySelector('.cr.now').textContent === '04:00:00');
});
test('the breadcrumb skips flat entries', () => {
  reset({ tasks: [task('a')], entries: [F('a', TODAY, 900)] }); ok($('clabel').hidden); eq(crumbs.children.length, 0);
});

// ---- submitted / reviewed stamps
test('Submit and Review buttons stamp the task and write history', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  click(cardOf('a').querySelector('[data-act=stamp][data-kind=submitted]'));
  ok(state.tasks[0].submittedAt); eq(state.tasks[0].log.map(l => l.kind + ':' + l.action), ['submitted:marked']);
  ok(cardOf('a').querySelector('.seg.submitted.on'));
});
test('reviewing an unsubmitted task submits it too', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  click(cardOf('a').querySelector('[data-act=stamp][data-kind=reviewed]'));
  ok(state.tasks[0].submittedAt && state.tasks[0].reviewedAt); eq(state.tasks[0].log.length, 2);
});
test('the × clears a stamp and logs it', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  click(cardOf('a').querySelector('[data-act=stamp][data-kind=submitted]'));
  click(cardOf('a').querySelector('[data-act=unstamp][data-kind=submitted]'));
  eq(state.tasks[0].submittedAt, null); eq(state.tasks[0].log.map(l => l.action), ['marked', 'cleared']);
});
test('editing a stamp date logs "edited" with the recorded time', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  openStamp(state.tasks[0], 'submitted'); $('sAt').value = '2026-11-18T09:30'; $('fStamp').requestSubmit();
  eq(state.tasks[0].log[0].action, 'marked'); ok(state.tasks[0].log[0].recordedAt, 'back-dated stamp records when it was entered');
  eq(isoDay(new Date(state.tasks[0].submittedAt)), '2026-11-18');
  openStamp(state.tasks[0], 'submitted'); $('sAt').value = '2026-11-19T09:30'; $('fStamp').requestSubmit();
  eq(state.tasks[0].log[1].action, 'edited');
});
test('the stamp dialog rejects an empty date', () => {
  reset({ tasks: [task('a')] }); openStamp(state.tasks[0], 'reviewed'); $('sAt').value = ''; $('fStamp').requestSubmit();
  eq($('sErr').textContent, 'Pick a date and time.'); dStamp.close();
});
test('history lists events, newest first', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] });
  click(cardOf('a').querySelector('[data-act=stamp][data-kind=submitted]')); click(cardOf('a').querySelector('[data-act=unstamp][data-kind=submitted]'));
  openHistory(state.tasks[0]); const li = [...$('hList').querySelectorAll('li')]; eq(li.length, 2); ok(/cleared/.test(li[0].textContent)); $('dHist').close();
});
test('history is empty at first', () => { reset({ tasks: [task('a')] }); openHistory(state.tasks[0]); ok(/No submitted or reviewed events/.test($('hList').textContent)); $('dHist').close(); });

// ---- delete, undo
test('deleting an entry can be undone', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H, 'u1'), E('a', TODAY, H, 2 * H, 'u2')] });
  click(cardOf('a').querySelector('[data-act=del-entry][data-uid=u1]')); eq(state.entries.map(e => e.uid), ['u2']);
  ok(!toastEl.hidden); click(toastEl.querySelector('button')); eq(state.entries.map(e => e.uid), ['u1', 'u2']);
});
test('deleting a task removes its entries; undo brings both back', () => {
  reset({ tasks: [task('a'), task('b')], entries: [E('a', TODAY, 0, H), E('b', TODAY, 0, H)] });
  openMenu(cardOf('a').querySelector('.dots'), state.tasks[0]); click(menuEl.querySelector('[data-m=delete]'));
  eq([state.tasks.length, state.entries.length], [1, 1]); click(toastEl.querySelector('button')); eq([state.tasks.length, state.entries.length], [2, 2]);
});
test('editing a task changes name, id and type; a taken id is refused', () => {
  reset({ tasks: [task('a', { id: 'A-1' }), task('b', { id: 'B-1' })] });
  openTask(state.tasks[0]); $('tName').value = 'Renamed'; $('tId').value = 'B-1'; $('fTask').requestSubmit(); ok(/already exists/.test($('tErr').textContent));
  $('tId').value = 'A-2'; $('tType').value = 't2'; $('fTask').requestSubmit();
  eq([state.tasks[0].name, state.tasks[0].id, state.tasks[0].typeId], ['Renamed', 'A-2', 't2']);
});
test('a new task needs a name', () => { reset(); openTask(null); $('tName').value = ' '; $('fTask').requestSubmit(); eq($('tErr').textContent, 'A name is required.'); dTask.close(); });
