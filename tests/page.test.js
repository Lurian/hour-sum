/* The page is safe to host on GitHub Pages: self-contained, described, not indexed. */
test('the page has a title and a description', () => {
  eq(document.title === 'Hour Sum' || document.title.length > 0, true);
  const d = document.querySelector('meta[name=description]'); ok(d && d.content.trim().length > 20, 'meta description');
});
test('the page has its own icon, so no /favicon.ico request goes to the host', () => {
  const l = document.querySelector('link[rel~=icon]'); ok(l, 'icon link'); ok(l.href.startsWith('data:'), 'icon is inline');
});
test('search engines are asked not to index this personal tool', () => {
  const r = document.querySelector('meta[name=robots]'); ok(r && /noindex/.test(r.content), 'robots noindex');
});
test('the page loads nothing from another host', () => {
  const external = [...document.querySelectorAll('[src],[href],[action]')].map(e => e.getAttribute('src') || e.getAttribute('href') || e.getAttribute('action')).filter(u => /^(https?:)?\/\//i.test(u));
  eq(external, []);
  ok(![...document.querySelectorAll('style')].some(s => /@import|url\(\s*['"]?(https?:)?\/\//i.test(s.textContent)), 'no remote CSS');
});
test('the viewport meta is set for phones', () => { ok(/width=device-width/.test(document.querySelector('meta[name=viewport]').content)); });
