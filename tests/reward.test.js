/* Rewards: set on the activity type, copied into each task when it is created. */
const TODAY = '2026-11-20';
const paid = (extra = {}) => reset({ types: [T1, T2, T3], ...extra });
const flat = rate => (rate ? [{ hours: null, rate }] : []);
const R = (completion, rate) => ({ completion, hourly: flat(rate) });

// ---- data
test('clean keeps type rewards and turns bad ones into 0', () => {
  const s = clean({ types: [{ id: 'a', name: 'A', max: 1, completion: 50, hourly: flat(20.5) }, { id: 'b', name: 'B', max: 1, completion: -5, hourly: 'x' }, { id: 'c', name: 'C', max: 1 }] });
  eq(s.types.map(t => [t.completion, t.hourly]), [[50, flat(20.5)], [0, []], [0, []]]);
});
test('clean keeps a task reward and reported hours; bad values become 0 / null', () => {
  const s = clean({ types: [T3], tasks: [task('a', { typeId: 't3', reward: R(50, 20), reportedSecs: 7200 }), task('b', { reward: { completion: -1, hourly: 'x' }, reportedSecs: -5 }), task('c')] });
  eq(s.tasks.map(t => t.reward), [R(50, 20), R(0, 0), R(0, 0)]); eq(s.tasks.map(t => t.reportedSecs), [7200, null, null]);
});
test('clean keeps tiers in order and makes the last one cover every other hour', () => {
  const s = clean({ types: [{ id: 'a', name: 'A', max: 1, hourly: [{ hours: 1, rate: 20 }, { hours: 2, rate: 15 }, { hours: 9, rate: 10 }] }] });
  eq(s.types[0].hourly, [{ hours: 1, rate: 20 }, { hours: 2, rate: 15 }, { hours: null, rate: 10 }]);
});
test('clean drops bad tiers', () => {
  const s = clean({ types: [{ id: 'a', name: 'A', max: 1, hourly: [{ hours: 0, rate: 5 }, { hours: -1, rate: 5 }, { hours: 1, rate: -2 }, { hours: 'x', rate: 5 }, null, { hours: 2, rate: 8 }, { hours: null, rate: 4 }] }] });
  eq(s.types[0].hourly, [{ hours: 2, rate: 8 }, { hours: null, rate: 4 }]);
});
test('a tier without hours ends the list', () => {
  const s = clean({ types: [{ id: 'a', name: 'A', max: 1, hourly: [{ hours: 1, rate: 5 }, { hours: null, rate: 4 }, { hours: 3, rate: 9 }] }] });
  eq(s.types[0].hourly, [{ hours: 1, rate: 5 }, { hours: null, rate: 4 }]);
});
test('newTask copies the reward of its type at creation', () => {
  paid(); const t = newTask('N', '', 't3'); eq(t.reward, R(50, 20)); eq(t.reportedSecs, null);
  eq(newTask('M', '', 't1').reward, R(0, 0));
});
test('changing the type reward later does not change an existing task', () => {
  paid(); state.tasks.push(newTask('Old', '', 't3')); state.types[2].completion = 99; state.types[2].hourly = flat(1);
  eq(state.tasks[0].reward, R(50, 20)); eq(newTask('New', '', 't3').reward, R(99, 1));
});
test('taskValue: completion plus hourly times the total hours when nothing is reported', () => {
  const v = taskValue({ reward: R(50, 20), reportedSecs: null }, 2.5 * H);
  eq([v.completion, v.hours, v.hourly, v.total], [50, 2.5, 50, 100]);
});
test('taskValue: reported hours replace the total hours', () => {
  const v = taskValue({ reward: R(50, 20), reportedSecs: 1.5 * H }, 4 * H); eq([v.hours, v.hourly, v.total], [1.5, 30, 80]);
});
test('taskValue: tiers pay the first hours at one rate and the rest at another', () => {
  const t = { reward: { completion: 0, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] }, reportedSecs: null };
  eq(taskValue(t, 2.5 * H).hourly, 35); eq(taskValue(t, 0.5 * H).hourly, 10); eq(taskValue(t, 0).hourly, 0); eq(taskValue(t, 1 * H).hourly, 20);
});
test('taskValue: three tiers', () => {
  const t = { reward: { completion: 5, hourly: [{ hours: 1, rate: 30 }, { hours: 2, rate: 20 }, { hours: null, rate: 10 }] }, reportedSecs: null };
  eq(taskValue(t, 4.5 * H).total, 5 + 30 + 40 + 15);
});
test('taskValue: tiers use the reported hours', () => {
  const t = { reward: { completion: 0, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] }, reportedSecs: 2 * H }; eq(taskValue(t, 9 * H).total, 30);
});
test('taskValue: a task without an hourly rate ignores hours', () => { eq(taskValue({ reward: R(50, 0), reportedSecs: null }, 9 * H).total, 50); eq(taskValue({ reward: R(0, 0), reportedSecs: null }, 9 * H).total, 0); });
test('merge: an existing task keeps its own reward', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20) })] });
  merge({ types: [T3], tasks: [task('a', { typeId: 't3', reward: R(1, 1) })], entries: [] }); eq(state.tasks[0].reward, R(50, 20));
});
test('merge: a new task from a saved file keeps the reward in the file', () => {
  paid(); merge({ types: [T3], tasks: [task('z', { typeId: 't3', reward: R(7, 3), reportedSecs: 3600 })], entries: [] });
  eq(state.tasks[0].reward, R(7, 3)); eq(state.tasks[0].reportedSecs, 3600);
});
test('merge: tasks from the old text format take the reward of the first type', () => {
  reset({ types: [{ ...T1, completion: 10, hourly: flat(5) }] }); merge(parseLegacy('20/11/2026\nX 00:00:00 -> 01:00:00')); eq(state.tasks[0].reward, R(10, 5));
});
test('reward survives a persist and load', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20), reportedSecs: 600 })] }); const s = load();
  eq(s.tasks[0].reward, R(50, 20)); eq(s.tasks[0].reportedSecs, 600); eq([s.types[2].completion, s.types[2].hourly], [50, flat(20)]);
});

// ---- activity type drawer
// limited = [[hours, rate], ...] are the first tiers; rate is what every other hour pays
const addType = (name, max, completion, rate, limited = []) => {
  click('[data-act=add-type]'); $('yName').value = name; $('yMax').value = max; $('yCompletion').value = completion;
  limited.forEach(([h, rt]) => { click('[data-act=add-tier]'); const row = [...drawer.querySelectorAll('.tier')].pop(); row.querySelector('.tHours').value = h; row.querySelector('.tRate').value = rt; });
  $('yRate').value = rate; $('fType').requestSubmit();
};
test('the type form saves a completion reward and one hourly rate', () => {
  openDrawer(); addType('Paid', '6', '50', '20.5'); const t = state.types[2]; eq([t.completion, t.hourly], [50, flat(20.5)]); closeDrawer();
});
test('the type form saves tiers: first hour at one rate, then another', () => {
  openDrawer(); addType('Tiered', '6', '', '10', [['1', '20']]); eq(state.types[2].hourly, [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }]); closeDrawer();
});
test('several tiers keep their order', () => {
  openDrawer(); addType('Tiered', '6', '', '5', [['1', '30'], ['2', '20']]); eq(state.types[2].hourly.map(t => [t.hours, t.rate]), [[1, 30], [2, 20], [null, 5]]); closeDrawer();
});
test('blank rewards mean no reward', () => { openDrawer(); addType('Free', '6', '', ''); eq([state.types[2].completion, state.types[2].hourly], [0, []]); closeDrawer(); });
test('tiers with a blank last rate leave the other hours unpaid', () => { openDrawer(); addType('Capped', '6', '', '', [['2', '10']]); eq(state.types[2].hourly, [{ hours: 2, rate: 10 }, { hours: null, rate: 0 }]); closeDrawer(); });
test('a negative reward is refused', () => {
  openDrawer(); addType('X', '6', '-1', ''); eq($('yErr').textContent, 'Rewards must be numbers of 0 or more.');
  $('yCompletion').value = ''; $('yRate').value = '-3'; $('fType').requestSubmit(); eq($('yErr').textContent, 'Rewards must be numbers of 0 or more.'); eq(state.types.length, 2); closeDrawer();
});
test('a tier needs hours above 0 and a rate of 0 or more', () => {
  openDrawer(); addType('X', '6', '', '5', [['0', '10']]); eq($('yErr').textContent, 'Each tier needs hours above 0.');
  drawer.querySelector('.tHours').value = '1'; drawer.querySelector('.tRate').value = '-1'; $('fType').requestSubmit(); eq($('yErr').textContent, 'Rewards must be numbers of 0 or more.');
  drawer.querySelector('.tHours').value = ''; drawer.querySelector('.tRate').value = '4'; $('fType').requestSubmit(); eq($('yErr').textContent, 'Each tier needs hours above 0.'); eq(state.types.length, 2); closeDrawer();
});
test('adding a tier keeps what was already typed', () => {
  openDrawer(); click('[data-act=add-type]'); $('yName').value = 'Keep'; click('[data-act=add-tier]'); eq($('yName').value, 'Keep'); eq(drawer.querySelectorAll('.tier').length, 1); closeDrawer();
});
test('a tier can be removed before saving', () => {
  openDrawer(); click('[data-act=add-type]'); click('[data-act=add-tier]'); click('[data-act=add-tier]'); click(drawer.querySelector('[data-act=del-tier]')); eq(drawer.querySelectorAll('.tier').length, 1); closeDrawer();
});
test('editing a type shows its tiers and rate', () => {
  paid({ types: [T1, { ...T3, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] }] }); openDrawer(); click('[data-act=edit-type][data-type=t3]');
  eq(drawer.querySelectorAll('.tier').length, 1); eq([drawer.querySelector('.tHours').value, drawer.querySelector('.tRate').value, $('yRate').value, $('yCompletion').value], ['1', '20', '10', '50']);
  $('yRate').value = '12'; $('fType').requestSubmit(); eq(state.types[1].hourly, [{ hours: 1, rate: 20 }, { hours: null, rate: 12 }]); closeDrawer();
});
test('editing a type that has one rate shows no tier rows', () => {
  paid(); openDrawer(); click('[data-act=edit-type][data-type=t3]'); eq(drawer.querySelectorAll('.tier').length, 0); eq($('yRate').value, '20'); closeDrawer();
});
test('the type list shows the rewards', () => {
  paid({ types: [T1, { ...T3, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] }, { ...T2, id: 't4', name: 'Flat', completion: 7, hourly: flat(3) }] }); openDrawer();
  const li = [...drawer.querySelectorAll('.tl li')]; ok(/50\.00/.test(li[1].textContent) && /20\.00/.test(li[1].textContent) && /10\.00/.test(li[1].textContent), li[1].textContent);
  ok(/7\.00/.test(li[2].textContent) && /3\.00/.test(li[2].textContent), li[2].textContent); ok(!/reward|\/h/.test(li[0].textContent), 'nothing for a type without rewards'); closeDrawer();
});

const pickType = id => { $('tType').value = id; $('tType').dispatchEvent(new Event('change')); };

// ---- tasks get the reward when they are created
test('a task made in the entry dialog gets the reward of the chosen type', () => {
  paid(); openEntry(null); $('eType').value = 't3'; $('eType').dispatchEvent(new Event('change')); eTask.value = '__new__'; eTask.dispatchEvent(new Event('change'));
  type('eNewName', 'Fresh'); type('eStart', '00:00:00'); type('eEnd', '01:00:00'); ok(submitEntry()); eq(state.tasks[0].reward, R(50, 20));
});
test('a task made in the task dialog gets the reward of the chosen type', () => {
  paid(); openTask(null); $('tName').value = 'Fresh'; pickType('t3'); $('fTask').requestSubmit(); eq(state.tasks[0].reward, R(50, 20));
});
test('a task created before a price change keeps its value; one created after gets the new price', () => {
  paid(); openTask(null); $('tName').value = 'Early'; pickType('t3'); $('fTask').requestSubmit();
  state.types[2].completion = 100; state.types[2].hourly = flat(40); persist(); render();
  openTask(null); $('tName').value = 'Late'; pickType('t3'); $('fTask').requestSubmit();
  eq(state.tasks.map(t => [t.name, t.reward.completion, t.reward.hourly[0].rate]), [['Early', 50, 20], ['Late', 100, 40]]);
});

// ---- the card
test('a card shows the task value; tooltip explains it', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20) })], entries: [E('a', TODAY, 0, 2.5 * H)] });
  const v = cardOf('a').querySelector('.val'); ok(v, 'value shown'); ok(/100\.00/.test(v.textContent), v.textContent);
  ok(/50\.00 completion/.test(v.title) && /2\.50 h/.test(v.title) && /20\.00/.test(v.title), v.title);
});
test('the card tooltip lists each tier', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: { completion: 0, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] } })], entries: [E('a', TODAY, 0, 2.5 * H)] });
  const v = cardOf('a').querySelector('.val'); ok(/35\.00/.test(v.textContent), v.textContent); ok(/1\.00 h × 20\.00/.test(v.title) && /1\.50 h × 10\.00/.test(v.title), v.title);
});
test('a card of a task without a reward shows no value', () => { reset({ tasks: [task('a')], entries: [E('a', TODAY, 0, H)] }); ok(!cardOf('a').querySelector('.val')); });
test('a completion-only task shows its fixed value with no entries', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 0) })] }); ok(/50\.00/.test(cardOf('a').querySelector('.val').textContent));
});
test('the card value follows added hours until hours are reported', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(0, 20) })], entries: [E('a', TODAY, 0, H)] });
  ok(/20\.00/.test(cardOf('a').querySelector('.val').textContent)); state.entries.push(E('a', TODAY, H, 2 * H)); render(); ok(/40\.00/.test(cardOf('a').querySelector('.val').textContent));
});

// ---- hours reported: asked when an hourly task is submitted
const SUBMIT = '2026-11-20T15:00:00.000Z'; // the test clock day, local time 12:00
const hourlyTask = (extra = {}) => paid({ tasks: [task('a', { typeId: 't3', reward: R(0, 20) })], entries: [E('a', TODAY, 0, 3 * H)], ...extra });
const submitBtn = key => cardOf(key).querySelector('[data-act=stamp][data-kind=submitted]');
const confirmStamp = () => $('fStamp').requestSubmit();

test('Submit on a task without an hourly reward stamps at once', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 0) })] }); click(submitBtn('a'));
  ok(state.tasks[0].submittedAt); ok(!dStamp.open); eq(state.tasks[0].reportedSecs, null);
});
test('Submit on an hourly task asks for the hours reported, prefilled with the total', () => {
  hourlyTask(); click(submitBtn('a'));
  ok(dStamp.open); ok(!$('sReportedWrap').hidden); eq($('sReported').value, '03:00:00'); eq(state.tasks[0].submittedAt, null, 'nothing stamped yet'); dStamp.close();
});
test('confirming with the default reports the total hours', () => {
  hourlyTask(); click(submitBtn('a')); confirmStamp();
  ok(state.tasks[0].submittedAt); eq(state.tasks[0].reportedSecs, 3 * H); ok(!dStamp.open); eq(state.tasks[0].log.map(l => l.action), ['marked']);
});
test('other hours reported are stored and used for the value', () => {
  hourlyTask(); click(submitBtn('a')); $('sReported').value = '01:30:00'; confirmStamp();
  eq(state.tasks[0].reportedSecs, 5400); ok(/30\.00/.test(cardOf('a').querySelector('.val').textContent)); ok(/1\.50 h reported/.test(cardOf('a').querySelector('.val').title));
});
test('a blank field reports the total hours', () => { hourlyTask(); click(submitBtn('a')); $('sReported').value = ''; confirmStamp(); eq(state.tasks[0].reportedSecs, 3 * H); });
test('hours reported must look like 00:00:00 and nothing is stamped on error', () => {
  hourlyTask(); click(submitBtn('a')); $('sReported').value = 'abc'; confirmStamp();
  eq($('sErr').textContent, 'Hours reported must look like 00:00:00.'); eq(state.tasks[0].submittedAt, null); ok(dStamp.open); dStamp.close();
});
test('hours reported uses the same time mask', () => { hourlyTask(); click(submitBtn('a')); type('sReported', '0130'); eq($('sReported').value, '01:30'); dStamp.close(); });
test('the reported hours field is hidden for Review and for tasks without an hourly reward', () => {
  hourlyTask(); openStamp(state.tasks[0], 'reviewed'); ok($('sReportedWrap').hidden); dStamp.close();
  paid({ tasks: [task('b', { typeId: 't3', reward: R(50, 0) })] }); openStamp(state.tasks[0], 'submitted'); ok($('sReportedWrap').hidden); dStamp.close();
});
test('Review on an unsubmitted hourly task submits it and keeps following the total hours', () => {
  hourlyTask(); click(cardOf('a').querySelector('[data-act=stamp][data-kind=reviewed]'));
  ok(state.tasks[0].submittedAt && state.tasks[0].reviewedAt); eq(state.tasks[0].reportedSecs, null); ok(!dStamp.open);
});
test('clearing the submission forgets the reported hours', () => {
  hourlyTask(); click(submitBtn('a')); $('sReported').value = '01:00:00'; confirmStamp();
  click(cardOf('a').querySelector('[data-act=unstamp][data-kind=submitted]')); eq(state.tasks[0].submittedAt, null); eq(state.tasks[0].reportedSecs, null);
});
test('changing the submitted date shows and can change the reported hours', () => {
  hourlyTask(); click(submitBtn('a')); $('sReported').value = '01:00:00'; confirmStamp();
  click(cardOf('a').querySelector('[data-act=edit-stamp][data-kind=submitted]')); eq($('sReported').value, '01:00:00');
  $('sReported').value = '02:00:00'; confirmStamp(); eq(state.tasks[0].reportedSecs, 2 * H);
});
test('the task dialog has no hours reported field', () => { ok(!$('tReported')); });
test('changing a task to another type copies the reward of that type', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20), reportedSecs: 3600 })] }); state.types[0].completion = 5; state.types[0].hourly = [];
  openTask(state.tasks[0]); pickType('t1'); $('fTask').requestSubmit();
  eq(state.tasks[0].reward, R(5, 0)); eq(state.tasks[0].reportedSecs, null);
});
test('keeping the type keeps the reward even after the type price changed', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20) })] }); state.types[2].completion = 1; state.types[2].hourly = flat(1);
  openTask(state.tasks[0]); $('tName').value = 'Renamed'; $('fTask').requestSubmit(); eq(state.tasks[0].reward, R(50, 20));
});

// ---- week summary: time reported / time worked / total value
const weekCard = i => side.querySelectorAll('.week')[i];
const metric = (w, cls) => w.querySelector('.met.' + cls + ' b').textContent;
test('the week summary shows only time reported, time worked and total value', () => {
  hourlyTask(); const w = weekCard(0);
  eq([...w.querySelectorAll('.met .lab')].map(l => l.textContent), ['Time reported', 'Time worked', 'Total value']);
  ok(!/Submitted|Reviewed/.test(side.textContent));
});
test('the week summary adds up the hours and the value', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20), reportedSecs: 2 * H, submittedAt: SUBMIT }), task('b', { typeId: 't3', reward: R(10, 0), submittedAt: SUBMIT })], entries: [E('a', TODAY, 0, 3 * H), E('b', TODAY, 0, H)] });
  const w = weekCard(0); eq(metric(w, 'rep'), '2.00 h'); eq(metric(w, 'tot'), '4.00 h'); eq(metric(w, 'val'), '100.00');
});
test('time reported follows the total hours for an hourly task that has none reported', () => {
  hourlyTask({ tasks: [task('a', { typeId: 't3', reward: R(0, 20), submittedAt: SUBMIT })] }); eq(metric(weekCard(0), 'rep'), '3.00 h'); eq(metric(weekCard(0), 'val'), '60.00');
});
test('time reported ignores tasks without an hourly reward', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 0), submittedAt: SUBMIT })], entries: [E('a', TODAY, 0, 3 * H)] }); eq(metric(weekCard(0), 'rep'), '0.00 h'); eq(metric(weekCard(0), 'val'), '50.00');
});
test('time worked counts by entry date; reported hours and value sit in the week of the submit date', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(0, 10), submittedAt: SUBMIT })], entries: [E('a', '2026-11-10', 0, 2 * H), E('a', TODAY, 0, H)] });
  const [latest, earlier] = [weekCard(0), weekCard(1)];
  eq(metric(latest, 'tot'), '1.00 h'); eq(metric(earlier, 'tot'), '2.00 h');
  eq(metric(latest, 'rep'), '3.00 h'); eq(metric(latest, 'val'), '30.00'); eq(metric(earlier, 'rep'), '0.00 h'); eq(metric(earlier, 'val'), '0.00');
});
test('a task that is not submitted adds no value and no reported hours to any week', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 20) })], entries: [E('a', TODAY, 0, 3 * H)] });
  const w = weekCard(0); eq(metric(w, 'tot'), '3.00 h'); eq(metric(w, 'rep'), '0.00 h'); eq(metric(w, 'val'), '0.00');
});
test('the value lands in the week of the submit date, even when the last entry is older', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(50, 0), submittedAt: SUBMIT })], entries: [E('a', '2026-11-10', 0, 2 * H)] });
  const [submitWeek, workWeek] = [weekCard(0), weekCard(1)];
  eq(metric(submitWeek, 'val'), '50.00'); eq(metric(submitWeek, 'tot'), '0.00 h'); eq(metric(workWeek, 'val'), '0.00'); eq(metric(workWeek, 'tot'), '2.00 h');
});
test('submitting a task through the dialog adds its value to the week', () => {
  hourlyTask(); eq(metric(weekCard(0), 'val'), '0.00');
  click('[data-act=stamp][data-kind=submitted][data-task=a]'); confirmStamp();
  ok(state.tasks[0].submittedAt, 'submitted'); eq(metric(weekCard(0), 'val'), '60.00');
});
test('the slim week column shows the same three figures', () => {
  hourlyTask(); sideCollapsed = true; render(); const w = side.querySelector('.week.mini');
  eq([...w.querySelectorAll('.mr')].map(r => r.className.replace('mr ', '')), ['rep', 'tot', 'val']);
});

// ---- polish found in the visual check
test('the type list says "next" for later tiers and keeps the reward on its own line', () => {
  paid({ types: [T1, { ...T3, hourly: [{ hours: 2, rate: 40 }, { hours: 3, rate: 30 }, { hours: null, rate: 25 }] }] }); openDrawer();
  const li = drawer.querySelectorAll('.tl li')[1], rw = li.querySelector('.trw');
  ok(rw, 'reward line'); ok(/first 2 h at 40\.00/.test(rw.textContent) && /next 3 h at 30\.00/.test(rw.textContent) && /then 25\.00\/h/.test(rw.textContent), rw.textContent);
  ok(!/first 3 h/.test(rw.textContent)); ok(!li.querySelector('.tmx').textContent.includes('completion'), 'max line has no reward'); closeDrawer();
});
test('a type without rewards has no reward line', () => { paid(); openDrawer(); ok(!drawer.querySelectorAll('.tl li')[0].querySelector('.trw')); closeDrawer(); });
test('the Submit dialog shows what was worked and the value of the hours typed', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: { completion: 50, hourly: [{ hours: 1, rate: 20 }, { hours: null, rate: 10 }] } })], entries: [E('a', TODAY, 0, 3 * H)] });
  click(submitBtn('a')); ok(/worked 03:00:00/i.test($('sHint').textContent) && /value 90\.00/i.test($('sHint').textContent), $('sHint').textContent);
  type('sReported', '010000'); ok(/value 70\.00/i.test($('sHint').textContent), $('sHint').textContent);
  type('sReported', '1:99'); eq($('sHint').textContent, 'Worked 03:00:00.'); dStamp.close();
});
test('the card value pill shows the reported hours once they are set', () => {
  paid({ tasks: [task('a', { typeId: 't3', reward: R(0, 20), reportedSecs: 5400 })], entries: [E('a', TODAY, 0, 3 * H)] });
  ok(/1\.50 h reported/.test(cardOf('a').querySelector('.val').textContent), cardOf('a').querySelector('.val').textContent);
  paid({ tasks: [task('b', { typeId: 't3', reward: R(0, 20) })], entries: [E('b', TODAY, 0, 3 * H)] }); ok(!/reported/.test(cardOf('b').querySelector('.val').textContent));
});

// ---- a task's own reward: the type is only a template
const tiersOf = (...pairs) => [...pairs.map(([hours, rate]) => ({ hours, rate })), ];
const dialogRows = () => [...dTask.querySelectorAll('#tTiers .tier')];
const tCard = (reward, extra = {}) => paid({ tasks: [task('a', { typeId: 't3', reward, ...extra })], entries: [E('a', TODAY, 0, 3 * H)] });
const saveTask = () => $('fTask').requestSubmit();

test('the task dialog shows the reward of the task, not of its type', () => {
  tCard({ completion: 7, hourly: [{ hours: 1, rate: 3 }, { hours: null, rate: 2 }] }); openTask(state.tasks[0]);
  eq([$('tCompletion').value, $('tRate').value, dialogRows().length, dialogRows()[0].querySelector('.tHours').value, dialogRows()[0].querySelector('.tRate').value], ['7', '2', 1, '1', '3']);
  dTask.close();
});
test('editing the completion reward changes only this task', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tCompletion').value = '75'; saveTask();
  eq(state.tasks[0].reward, R(75, 20)); eq([state.types[2].completion, state.types[2].hourly], [50, flat(20)], 'the template is untouched');
});
test('editing the hourly rate changes only this task', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tRate').value = '35'; saveTask(); eq(state.tasks[0].reward, R(50, 35)); eq(state.types[2].hourly, flat(20));
});
test('a task can get tiers of its own', () => {
  tCard(R(0, 20)); openTask(state.tasks[0]); click(dTask.querySelector('[data-act=add-tier]'));
  dialogRows()[0].querySelector('.tHours').value = '2'; dialogRows()[0].querySelector('.tRate').value = '40'; saveTask();
  eq(state.tasks[0].reward.hourly, [{ hours: 2, rate: 40 }, { hours: null, rate: 20 }]); eq(state.types[2].hourly, flat(20));
});
test('a tier can be removed from a task', () => {
  tCard({ completion: 0, hourly: [{ hours: 1, rate: 30 }, { hours: null, rate: 10 }] }); openTask(state.tasks[0]); click(dTask.querySelector('[data-act=del-tier]')); saveTask();
  eq(state.tasks[0].reward.hourly, flat(10));
});
test('relabelling follows the rows in the task dialog', () => {
  tCard(R(0, 20)); openTask(state.tasks[0]); eq($('tRateLbl').textContent, 'Every hour at'); click(dTask.querySelector('[data-act=add-tier]')); eq($('tRateLbl').textContent, 'Every hour after that, at'); dTask.close();
});
test('the edited value shows on the card', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tCompletion').value = '0'; $('tRate').value = '10'; saveTask(); ok(/30\.00/.test(cardOf('a').querySelector('.val').textContent));
});
test('an edited reward survives a later change of the template', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tCompletion').value = '75'; saveTask(); state.types[2].completion = 1; state.types[2].hourly = flat(1); persist(); render();
  eq(state.tasks[0].reward, R(75, 20));
});
test('an edited reward survives a reload', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tCompletion').value = '75'; saveTask(); eq(load().tasks[0].reward, R(75, 20));
});
test('a task can be given a reward when its type has none', () => {
  reset({ tasks: [task('a')] }); openTask(state.tasks[0]); $('tCompletion').value = '10'; $('tRate').value = '5'; saveTask(); eq(state.tasks[0].reward, R(10, 5));
});
test('a task can lose its hourly reward, so Submit stamps at once', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]); $('tRate').value = ''; saveTask(); eq(state.tasks[0].reward.hourly, []);
  click(submitBtn('a')); ok(state.tasks[0].submittedAt); ok(!dStamp.open);
});
test('bad numbers in the task dialog are refused and nothing is saved', () => {
  tCard(R(50, 20)); openTask(state.tasks[0]);
  $('tCompletion').value = '-5'; saveTask(); eq($('tErr').textContent, 'Rewards must be numbers of 0 or more.'); ok(dTask.open); eq(state.tasks[0].reward, R(50, 20));
  $('tCompletion').value = '5'; click(dTask.querySelector('[data-act=add-tier]')); saveTask(); eq($('tErr').textContent, 'Each tier needs hours above 0.'); eq(state.tasks[0].reward, R(50, 20)); dTask.close();
});
test('changing the type loads that type’s template into the editor', () => {
  tCard(R(7, 3)); openTask(state.tasks[0]); pickType('t3'); eq([$('tCompletion').value, $('tRate').value], ['50', '20']);
  pickType('t1'); eq([$('tCompletion').value, $('tRate').value], ['', '']); dTask.close();
});
test('after the type changed, the template can still be adjusted before saving', () => {
  tCard(R(7, 3)); state.types[0].completion = 5; state.types[0].hourly = flat(4); openTask(state.tasks[0]); pickType('t1'); $('tRate').value = '9'; saveTask();
  eq([state.tasks[0].typeId, state.tasks[0].reward], ['t1', R(5, 9)]); eq(state.types[0].hourly, flat(4));
});
test('Use type template resets the editor to the template of the chosen type', () => {
  tCard(R(7, 3)); openTask(state.tasks[0]); $('tCompletion').value = '999'; click(dTask.querySelector('[data-act=reset-reward]'));
  eq([$('tCompletion').value, $('tRate').value], ['50', '20']); dTask.close();
});
test('the dialog says the reward is for this task only', () => { tCard(R(50, 20)); openTask(state.tasks[0]); ok(/this task only/i.test(dTask.textContent)); dTask.close(); });
test('a new task starts from the template of the chosen type and can differ', () => {
  paid(); openTask(null); pickType('t3'); eq([$('tCompletion').value, $('tRate').value], ['50', '20']);
  $('tName').value = 'Custom'; $('tCompletion').value = '80'; saveTask(); eq(state.tasks[0].reward, R(80, 20)); eq([state.types[2].completion, state.types[2].hourly], [50, flat(20)]);
});
test('a new task with the default type opens with an empty editor', () => { reset(); openTask(null); eq([$('tCompletion').value, $('tRate').value, dialogRows().length], ['', '', 0]); dTask.close(); });
test('editing the reward does not clear the reported hours', () => {
  tCard(R(0, 20), { reportedSecs: 3600 }); openTask(state.tasks[0]); $('tRate').value = '30'; saveTask(); eq(state.tasks[0].reportedSecs, 3600);
});
