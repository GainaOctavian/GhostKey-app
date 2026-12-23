// Shared by apm-labs-site and GhostKey-app: change both.
// Counts how long the page is read, which part, how far, and which links and buttons are used.
// Sends totals only. No cookies, no visitor id, and never anything typed, pasted or opened on the page:
// names of headings, links and buttons are read once, when the page loads.
(() => {
  // Open any page once with ?own=1 to leave this browser out of the numbers, ?own=0 to count it again.
  let own = false;
  try {
    const set = new URLSearchParams(location.search).get('own');
    if (set === '1') localStorage.setItem('apm-own', '1');
    if (set === '0') localStorage.removeItem('apm-own');
    own = localStorage.getItem('apm-own') === '1';
  } catch { /* storage is off */ }
  if (own || navigator.webdriver || navigator.globalPrivacyControl || !/(^|\.)apmlabs\.dev$/.test(location.hostname)) return;

  const clean = (t) => t.replace(/\s+/g, ' ').trim().slice(0, 80);
  const heads = [...document.querySelectorAll('main h1, main h2')].map((el) => [el, clean(el.textContent)]);
  const names = new Map();
  for (const el of document.querySelectorAll('a[href], button, summary')) {
    let name = clean(el.textContent) || clean(el.getAttribute('aria-label') ?? '');
    if (el.href && /^https?:$/.test(el.protocol)) {
      const same = el.host === location.host;
      name = same && el.pathname === location.pathname && el.hash ? el.hash : (same ? '' : el.host) + el.pathname;
    }
    if (name) names.set(el, name.slice(0, 80));
  }

  let rows = new Map(), seconds = 0, active = Date.now(), seen = false;
  const add = (kind, name, n = 1) => { const k = kind + '\n' + name; rows.set(k, (rows.get(k) ?? 0) + n); };
  const reached = new Set();
  const once = (kind, name) => { if (!reached.has(kind + name)) { reached.add(kind + name); add(kind, name); } };

  for (const e of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(e, () => { active = Date.now(); }, { passive: true, capture: true });
  document.addEventListener('click', (e) => {
    const el = e.target.closest?.('a[href], button, summary');
    if (names.has(el)) add('click', names.get(el));
  }, true);

  const tick = () => {
    if (document.visibilityState !== 'visible') return;
    if (!seen) { seen = true; add('view', innerWidth < 700 ? 'phone' : 'computer'); }
    const depth = (scrollY + innerHeight) / document.documentElement.scrollHeight;
    for (const d of [25, 50, 75, 100]) if (depth * 100 >= d - 1) once('depth', String(d));
    if (Date.now() - active > 30000) return; // open, but nobody is there
    seconds += 1;
    add('time', 'seconds');
    for (const s of [10, 30, 60, 180]) if (seconds >= s) once('stay', String(s));
    const here = heads.filter(([el]) => el.getClientRects().length && el.getBoundingClientRect().top < innerHeight * 0.6).pop();
    if (here) add('read', here[1]);
  };
  const send = () => {
    if (!rows.size) return;
    const list = [...rows].map(([k, n]) => [...k.split('\n'), n]);
    rows = new Map();
    for (let i = 0; i < list.length; i += 40) navigator.sendBeacon('https://stats.apmlabs.dev/', JSON.stringify({ path: location.pathname, rows: list.slice(i, i + 40) }));
  };
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); else active = Date.now(); });
  addEventListener('pagehide', send);
})();
