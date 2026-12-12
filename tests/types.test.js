/* The activity types drawer. */
const names = () => state.types.map(t => t.name);
const addType = (name, max, compute) => {
  click('[data-act=add-type]'); $('yName').value = name; $('yMax').value = max; $('yCompute').checked = !!compute; $('fType').requestSubmit();
};

test('the drawer opens and closes from the header button and Escape', () => {
  click('#bTypes'); ok(drawer.classList.contains('open')); eq($('bTypes').getAttribute('aria-expanded'), 'true');
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); ok(!drawer.classList.contains('open'));
});
test('the scrim closes the drawer', () => { click('#bTypes'); click('#scrim'); ok(!drawer.classList.contains('open')); });
test('the list shows the default pill, max, task count and compute pill', () => {
  reset({ tasks: [task('a'), task('d', { typeId: 't2' }), task('e', { typeId: 't2' })] }); openDrawer();
  const li = [...drawer.querySelectorAll('.tl li')]; eq(li.length, 2);
  ok(li[0].textContent.includes('default') && li[0].textContent.includes('compute') && li[0].textContent.includes('1 task'));
  ok(li[1].textContent.includes('2 tasks') && !li[1].textContent.includes('compute')); closeDrawer();
});
test('adding a type saves name, max and the compute flag', () => {
  openDrawer(); addType('Review', '2.5', true);
  const t = state.types[2]; eq([t.name, t.max, t.compute], ['Review', 2.5, true]); eq(JSON.parse(localStorage.getItem(KEY)).types.length, 3); closeDrawer();
});
test('adding a type validates name, max and duplicates', () => {
  openDrawer();
  addType('', '3'); eq($('yErr').textContent, 'A name is required.');
  $('yName').value = 'X'; $('yMax').value = '0'; $('fType').requestSubmit(); eq($('yErr').textContent, 'Max must be a number of hours above 0, or empty for no limit.');
  $('yMax').value = '-2'; $('fType').requestSubmit(); eq($('yErr').textContent, 'Max must be a number of hours above 0, or empty for no limit.');
  $('yName').value = 'std'; $('yMax').value = '3'; $('fType').requestSubmit(); eq($('yErr').textContent, 'A type with this name already exists.');
  eq(state.types.length, 2); closeDrawer();
});
test('editing a type changes it in place, and may keep its own name', () => {
  openDrawer(); click('[data-act=edit-type][data-type=t2]'); eq($('yName').value, 'Dev');
  $('yMax').value = '5'; $('yCompute').checked = true; $('fType').requestSubmit();
  eq([state.types[1].name, state.types[1].max, state.types[1].compute], ['Dev', 5, true]); closeDrawer();
});
test('changing a type max changes the limit on its cards', () => {
  reset({ tasks: [task('d', { typeId: 't2' })], entries: [E('d', '2026-11-20', 0, 3 * H)] });
  ok(!cardOf('d').classList.contains('warn')); state.types[1].max = 3; render(); ok(cardOf('d').classList.contains('warn'));
});
test('cancel closes the form without saving', () => { openDrawer(); click('[data-act=add-type]'); click('[data-act=cancel-type]'); ok(!$('fType')); eq(state.types.length, 2); closeDrawer(); });
test('types move up and down; the first type is the default', () => {
  openDrawer(); click('[data-act=move-down][data-type=t1]'); eq(names(), ['Dev', 'Std']); eq(defaultTypeId(), 't2');
  ok(drawer.querySelector('[data-act=move-up][data-type=t2]').disabled, 'first cannot go up'); closeDrawer();
});
test('a used type cannot be deleted', () => {
  reset({ tasks: [task('a')] }); openDrawer(); click('[data-act=del-type][data-type=t1]');
  eq(state.types.length, 2); ok(/is used by 1 task/.test(toastEl.textContent)); closeDrawer();
});
test('an unused type is deleted and undo restores it', () => {
  openDrawer(); click('[data-act=del-type][data-type=t2]'); eq(names(), ['Std']); click(toastEl.querySelector('button')); eq(names(), ['Std', 'Dev']); closeDrawer();
});
test('the last type cannot be deleted', () => {
  reset({ types: [T1] }); openDrawer(); click('[data-act=del-type][data-type=t1]'); eq(state.types.length, 1); ok(/Keep at least one/.test(toastEl.textContent)); closeDrawer();
});
test('a new task takes the default type', () => { reset(); openTask(null); eq($('tType').value, 't1'); dTask.close(); });

// ---- the hour limit is optional
test('a type may have no max: the form saves null and the list says no limit', () => {
  openDrawer(); addType('Open', '');
  const t = state.types.find(x => x.name === 'Open'); eq(t.max, null); eq(JSON.parse(localStorage.getItem(KEY)).types.find(x => x.name === 'Open').max, null);
  ok(/no limit/.test([...drawer.querySelectorAll('.tl li')].find(li => /Open/.test(li.textContent)).querySelector('.tmx').textContent)); closeDrawer();
});
test('a task of a type with no max has no limit pill, no scale and no warning, however long it runs', () => {
  reset({ types: [{ id: 'o', name: 'Open', max: null, compute: false }], tasks: [task('a', { typeId: 'o' })], entries: [E('a', '2026-11-20', 0, 40 * H)] });
  const c = cardOf('a'); ok(!c.querySelector('.scale'), 'no scale'); ok(!c.classList.contains('over') && !c.classList.contains('warn')); ok(!c.querySelector('.pill.over, .pill.warn'));
});
test('clearing the max of an existing type removes the limit from its cards', () => {
  reset({ types: [T1], tasks: [task('a')], entries: [E('a', '2026-11-20', 0, 7 * H)] }); ok(cardOf('a').classList.contains('over'));
  openDrawer(); click('[data-act=edit-type][data-type=t1]'); $('yMax').value = ''; $('fType').requestSubmit();
  eq(state.types[0].max, null); ok(!cardOf('a').classList.contains('over')); ok(!cardOf('a').querySelector('.scale')); closeDrawer();
});
test('the type picker lists a type without max with no max text', () => {
  reset({ types: [T1, { id: 'o', name: 'Open', max: null }] });
  const sel = document.createElement('select'); fillTypes(sel, 'o'); eq([...sel.options].map(o => o.textContent), ['Std · max 6 h', 'Open']);
});
