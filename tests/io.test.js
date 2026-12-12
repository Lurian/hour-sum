/* Import, Save as JSON, and persistence. */
const TODAY = '2026-11-20';
const importText = text => { click('#bImport'); $('iText').value = text; $('fImport').requestSubmit(); };

test('import of the old text format adds tasks and entries and reports it', () => {
  importText('20/11/2026\nTask 1 DEV-1\nTask 1 - 09:00:00 -> 10:30:00\nOther 11:00:00 -> 12:00:00');
  eq([state.tasks.length, state.entries.length], [2, 2]); ok(!dImport.open); ok(/Imported 2 entries, 2 new tasks/.test(toastEl.textContent));
});
test('importing the same text twice adds nothing and says so', () => {
  const t = '20/11/2026\nA 09:00:00 -> 10:00:00'; importText(t); importText(t);
  eq(state.entries.length, 1); eq($('iErr').textContent, 'Everything in there is already imported.'); dImport.close();
});
test('import reports lines it did not understand', () => { importText('20/11/2026\nA 09:00:00 -> 10:00:00\nwhat is this'); ok(/1 line not understood/.test(toastEl.textContent)); });
test('import refuses empty text, broken JSON and unknown JSON', () => {
  click('#bImport'); $('iText').value = ' '; $('fImport').requestSubmit(); eq($('iErr').textContent, 'Nothing to import.');
  $('iText').value = '{oops'; $('fImport').requestSubmit(); ok(/does not parse/.test($('iErr').textContent));
  $('iText').value = '{"a":1}'; $('fImport').requestSubmit(); ok(/Unrecognised JSON/.test($('iErr').textContent));
  $('iText').value = 'nothing useful here'; $('fImport').requestSubmit(); eq($('iErr').textContent, 'No entries found in that text.'); dImport.close();
});
test('import of a saved JSON brings in types, flat entries and history', () => {
  const at = '2026-11-18T12:00:00.000Z';
  importText(JSON.stringify({ app: 'hour-sum', version: 3, types: [{ id: 'z', name: 'Zed', max: 3, compute: true }], tasks: [task('a', { typeId: 'z', log: [{ kind: 'submitted', action: 'marked', at }], submittedAt: at })], entries: [E('a', TODAY, 0, H), F('a', TODAY, 900)] }));
  ok(state.types.some(t => t.name === 'Zed' && t.compute)); eq(state.entries.filter(e => e.compute).length, 1); eq(state.tasks[0].log.length, 1);
  ok(/1 new activity type/.test(toastEl.textContent));
});
test('import accepts the old { current: "text" } JSON', () => { importText(JSON.stringify({ current: '20/11/2026\nA 09:00:00 -> 10:00:00' })); eq(state.entries.length, 1); });
test('undo after an import restores the previous state', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] }); importText('20/11/2026\nB 09:00:00 -> 10:00:00');
  eq(state.entries.length, 2); click(toastEl.querySelector('button')); eq(state.entries.length, 1); eq(state.tasks.length, 1);
});
test('Save builds a JSON file with types, tasks and entries', () => {
  reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H), F('a', TODAY, 900)] });
  const blobs = []; const realCreate = URL.createObjectURL; const realPicker = window.showSaveFilePicker; const realClick = HTMLAnchorElement.prototype.click;
  let download = '';
  window.showSaveFilePicker = undefined;
  URL.createObjectURL = b => { blobs.push(b); return 'blob:test'; };
  HTMLAnchorElement.prototype.click = function () { download = this.download; };
  try { click('#bSave'); } finally { URL.createObjectURL = realCreate; window.showSaveFilePicker = realPicker; HTMLAnchorElement.prototype.click = realClick; }
  eq(blobs.length, 1); eq(download, 'hour-sum-2026-11-20.json'); eq(blobs[0].type, 'application/json');
});
test('Save output round-trips through Import', () => {
  reset({ tasks: [task('a', { name: 'Alpha', id: 'A-1' })], entries: [E('a', TODAY, 0, H, 'u1'), F('a', TODAY, 900, 'u2')] });
  const json = JSON.stringify({ app: 'hour-sum', version: 3, types: state.types, tasks: state.tasks, entries: state.entries });
  reset(); importText(json);
  eq(state.tasks.map(t => t.name), ['Alpha']); eq(state.entries.map(e => [e.start, e.end, !!e.compute]), [[0, 3600, false], [0, 900, true]]);
});
test('every change is persisted to localStorage', () => {
  reset({ tasks: [task('a')] }); openEntry(null); type('eStart', '00:00:00'); type('eEnd', '00:10:00'); submitEntry();
  eq(JSON.parse(localStorage.getItem(KEY)).entries.length, 1);
});
