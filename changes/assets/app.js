// The changelog site's only script: filters, sorts and pages the prerendered list, keeping the filter state
// in the address (q, type, vis, sort, show). No framework, no keyboard shortcuts (DESIGN.md).
(function () {
  'use strict';
  const root = document.querySelector('[data-list-root]');
  if (!root) return;
  const page = document.body.dataset.page;
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const nf = new Intl.NumberFormat('en-GB');
  const PAGE = Number(root.dataset.pageSize) || 10;
  // The build picks the word that fits the total: "1 of 1 change", "1 of 3 changes".
  const noun = root.dataset.noun;
  const list = $('[data-list]');
  const items = [...list.children].filter((el) => el.matches('.row, .entry'));
  const q = $('[data-q]'), sortEl = $('[data-sort]'), count = $('[data-count]'), more = $('[data-more]'), empty = $('[data-empty]');
  const DEF_SORT = page === 'index' ? 'updated' : 'newest';

  // "3 days ago" stays true between builds.
  const ago = (iso) => {
    const m = Math.max(0, (Date.now() - Date.parse(iso)) / 6e4);
    if (m < 60) return `${Math.round(m)} min ago`;
    if (m < 1440) return `${Math.round(m / 60)} h ago`;
    const d = Math.round(m / 1440);
    return d === 1 ? 'yesterday' : d < 31 ? `${d} days ago` : null;
  };
  for (const el of document.querySelectorAll('[data-ago]')) {
    const t = el.dataset.ago && ago(el.dataset.ago);
    if (t) el.textContent = t;
  }

  const p = new URLSearchParams(location.search);
  const s = {
    q: p.get('q') || '',
    type: p.get('type') || 'all',
    vis: p.get('vis') || 'all',
    sort: p.get('sort') || DEF_SORT,
    show: Math.max(PAGE, Number(p.get('show')) || PAGE),
  };
  if (q) q.value = s.q;
  if (sortEl) {
    if (![...sortEl.options].some((o) => o.value === s.sort)) s.sort = DEF_SORT;
    sortEl.value = s.sort;
  }

  const sorts = {
    updated: (a, b) => b.dataset.updated - a.dataset.updated || a.dataset.name.localeCompare(b.dataset.name),
    active: (a, b) => b.dataset.active - a.dataset.active || b.dataset.updated - a.dataset.updated,
    name: (a, b) => a.dataset.name.localeCompare(b.dataset.name),
    newest: (a, b) => b.dataset.ms - a.dataset.ms,
    oldest: (a, b) => a.dataset.ms - b.dataset.ms,
  };

  function write() {
    const u = new URLSearchParams(location.search);
    const set = (k, v, d) => (v && v !== d ? u.set(k, v) : u.delete(k));
    set('q', s.q, ''); set('type', s.type, 'all'); set('vis', s.vis, 'all'); set('sort', s.sort, DEF_SORT);
    set('show', s.show > PAGE ? String(s.show) : '', '');
    const qs = u.toString();
    history.replaceState(null, '', (qs ? `?${qs}` : location.pathname) + location.hash);
  }

  /** Filters one timeline entry's PRs in place; returns how many still show, or -1 to hide the card. */
  function filterEntry(el, needle) {
    const relHit = needle && el.dataset.title.includes(needle);
    const prs = el.querySelectorAll('li[data-g]');
    const c = { all: 0, feat: 0, fix: 0 };
    for (const li of prs) {
      const ok = (s.type === 'all' || li.dataset.g === s.type) && (!needle || relHit || li.textContent.toLowerCase().includes(needle));
      li.hidden = !ok;
      if (ok) { c.all++; if (c[li.dataset.g] !== undefined) c[li.dataset.g]++; }
    }
    for (const g of el.querySelectorAll('.pr-group')) {
      const n = g.querySelectorAll('li[data-g]:not([hidden])').length;
      g.hidden = !n;
      g.querySelector('[data-gc]').textContent = n;
    }
    const filtered = Boolean(needle) || s.type !== 'all';
    for (const span of el.querySelectorAll('[data-n]')) {
      const n = c[span.dataset.n];
      span.innerHTML = `<b>${nf.format(n)}</b> ${n === 1 ? span.dataset.one : span.dataset.many}`;
      // Under a filter, a 0 next to the matches is noise: only the PR count stays.
      span.hidden = filtered && n === 0 && span.dataset.n !== 'all';
    }
    const det = el.querySelector('details');
    if (filtered && !el.dataset.wasOpen) { el.dataset.wasOpen = det.open ? '1' : '0'; det.open = true; }
    if (!filtered && el.dataset.wasOpen) { det.open = el.dataset.wasOpen === '1'; delete el.dataset.wasOpen; }
    return !filtered || c.all || (relHit && s.type === 'all') ? c.all : -1;
  }

  function draw() {
    const needle = s.q.trim().toLowerCase();
    let matched = [];
    let changes = 0;
    for (const el of items) {
      let ok;
      if (page === 'index') {
        ok = (s.vis === 'all' || el.dataset.vis === s.vis) && (!needle || `${el.dataset.name} ${el.querySelector('.row-body p').textContent.toLowerCase()}`.includes(needle));
      } else {
        const n = filterEntry(el, needle);
        ok = n >= 0;
        if (ok) changes += n;
      }
      if (ok) matched.push(el);
    }
    matched.sort(sorts[s.sort] || (() => 0));
    const shown = new Set(matched.slice(0, s.show));
    // Reorder only when the order changed, so open cards keep their place.
    const order = [...matched, ...items.filter((el) => !shown.has(el) && !matched.includes(el))];
    if (order.some((el, i) => list.children[i] !== el)) for (const el of order) list.appendChild(el);
    for (const el of items) el.hidden = !shown.has(el);
    const total = Number(root.dataset.total) || 0;
    if (count) count.textContent = page === 'index' ? `${matched.length} of ${total} ${noun}` : `${nf.format(changes)} of ${nf.format(total)} ${noun}`;
    if (empty) empty.hidden = matched.length > 0 || items.length === 0;
    if (more) {
      const left = matched.length - shown.size;
      more.hidden = left <= 0;
      more.textContent = `Show ${Math.min(left, PAGE)} more (${left} left)`;
    }
    for (const b of $$('button[data-type]')) b.setAttribute('aria-pressed', String(b.dataset.type === s.type));
    for (const b of $$('button[data-vis]')) b.setAttribute('aria-pressed', String(b.dataset.vis === s.vis));
    const filtered = s.q || s.type !== 'all' || s.vis !== 'all';
    for (const b of $$('.list-head [data-clear]')) b.hidden = !filtered;
    write();
  }

  let t;
  if (q) q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { s.q = q.value; s.show = PAGE; draw(); }, 120); });
  if (sortEl) sortEl.addEventListener('change', () => { s.sort = sortEl.value; draw(); });
  root.addEventListener('click', (e) => {
    // Buttons only: a repository row carries data-vis too, as the value the filter reads.
    const b = e.target.closest('button[data-type],button[data-vis],button[data-more],button[data-clear]');
    if (!b || !root.contains(b)) return;
    if (b.dataset.type) { s.type = b.dataset.type; s.show = PAGE; }
    else if (b.dataset.vis) { s.vis = b.dataset.vis; s.show = PAGE; }
    else if (b.hasAttribute('data-more')) s.show += PAGE;
    else { s.q = ''; s.type = 'all'; s.vis = 'all'; s.show = PAGE; if (q) q.value = ''; }
    draw();
  });

  // A release link (#r-v1.2.0) to an entry past the first page shows enough entries to reach it.
  function reveal() {
    const target = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target || !items.includes(target)) return;
    if (target.hidden) {
      s.q = ''; s.type = 'all'; if (q) q.value = '';
      draw();
      const idx = [...list.children].indexOf(target);
      if (idx >= s.show) { s.show = Math.ceil((idx + 1) / PAGE) * PAGE; draw(); }
      target.querySelector('details')?.setAttribute('open', '');
      target.scrollIntoView();
      return;
    }
    target.querySelector('details')?.setAttribute('open', '');
  }
  window.addEventListener('hashchange', reveal);

  // Default state: the prerendered page is already right; only redraw when the address asks for more.
  if (s.q || s.type !== 'all' || s.vis !== 'all' || s.sort !== DEF_SORT || s.show > PAGE) draw();
  else if (more) {
    const left = items.length - Math.min(items.length, PAGE);
    more.hidden = left <= 0;
    more.textContent = `Show ${Math.min(left, PAGE)} more (${left} left)`;
  }
  reveal();
})();
