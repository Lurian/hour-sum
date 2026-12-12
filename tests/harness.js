// Tiny test framework. Tests are synchronous; each one starts from a clean state.
(() => {
  const tests = [];
  window.test = (name, fn) => tests.push({ name, fn });
  window.eq = (actual, expected, msg = '') => {
    const a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) throw new Error(`${msg} expected ${e} but got ${a}`.trim());
  };
  window.ok = (cond, msg = 'assertion failed') => { if (!cond) throw new Error(msg); };
  window.throwsNot = fn => { try { fn(); } catch (e) { throw new Error('threw ' + e.message); } };

  // builders
  window.T1 = { id: 't1', name: 'Std', max: 6, compute: true };   // allows flat time
  window.T2 = { id: 't2', name: 'Dev', max: 4, compute: false };  // clock time only
  window.T3 = { id: 't3', name: 'Paid', max: 6, compute: false, completion: 50, hourly: [{ hours: null, rate: 20 }] }; // pays 50 on completion + 20 per hour
  window.task = (key, over = {}) => ({ key, id: '', name: key, typeId: 't1', submittedAt: null, reviewedAt: null, log: [], ...over });
  window.E = (taskId, date, start, end, uid) => ({ uid: uid || `${taskId}-${date}-${start}-${end}`, taskId, date, start, end });
  window.F = (taskId, date, secs, uid) => ({ uid: uid || `${taskId}-${date}-flat${secs}`, taskId, date, start: 0, end: secs, compute: true });
  window.H = 3600;

  // put the app into a known state and clean the UI
  window.reset = (seed = {}) => {
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    if (drawer.classList.contains('open')) closeDrawer();
    typeForm = null; sideCollapsed = false;
    toastEl.hidden = true;
    localStorage.clear();
    state = clean({ types: [T1, T2], tasks: [], entries: [], ...seed });
    persist(); render();
  };
  window.type = (id, value) => { const el = document.getElementById(id); el.value = value; el.dispatchEvent(new Event('input', { bubbles: true })); };
  window.click = el => (typeof el === 'string' ? document.querySelector(el) : el).click();
  window.cardOf = key => document.querySelector(`details.card[data-task="${key}"]`);
  window.barOf = key => [...cardOf(key).querySelectorAll('.bar2 i')].map(i => ({ flat: i.classList.contains('flat'), width: parseFloat(i.style.width), color: getComputedStyle(i).backgroundColor }));
  window.rowsOf = key => [...cardOf(key).querySelectorAll('tr')].map(tr => tr.querySelector('.tm').textContent.replace(/\s+/g, ' ').trim());

  window.addEventListener('load', () => {
    const results = [];
    for (const t of tests) {
      try { reset(); t.fn(); results.push({ name: t.name, ok: true }); }
      catch (e) { results.push({ name: t.name, ok: false, error: String(e && e.message || e) }); }
    }
    reset();
    document.title = JSON.stringify(results);
  });
})();
