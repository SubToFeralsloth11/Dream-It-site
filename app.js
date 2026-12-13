'use strict';
// Renders the whole tracker from data.json. Edit data.json, not this file, to update the site.

const $ = (sel) => document.querySelector(sel);

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style') node.style.cssText = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}

function fmtDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function renderHeader(p) {
  document.title = `${p.name} · Dev Tracker`;
  $('#tagline').textContent = p.tagline;
  const links = $('#links');
  if (p.repo) links.append(el('a', { href: p.repo, target: '_blank', rel: 'noopener', text: 'Game repo' }));
  if (p.siteRepo) links.append(el('a', { href: p.siteRepo, target: '_blank', rel: 'noopener', text: 'Site repo' }));
}

function renderOverview(data) {
  const areas = data.areas;
  const overall = data.overall ?? Math.round(areas.reduce((s, a) => s + a.percent, 0) / areas.length);
  const r = 88, circ = 2 * Math.PI * r;
  const ring = el('div', { class: 'ring' });
  ring.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true">
      <circle class="track" cx="100" cy="100" r="${r}" fill="none" stroke-width="14"/>
      <circle class="fill" cx="100" cy="100" r="${r}" fill="none" stroke-width="14" stroke-linecap="butt"
        stroke-dasharray="${circ}" stroke-dashoffset="${circ}"/></svg>`;
  ring.append(el('div', { class: 'val' }, el('b', { text: `${overall}%` }), el('small', { text: 'Overall' })));
  ring.setAttribute('role', 'img');
  ring.setAttribute('aria-label', `Overall progress ${overall} percent`);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ring.querySelector('.fill').style.strokeDashoffset = circ * (1 - overall / 100);
  }));

  const done = data.tasks.filter((t) => t.status === 'done').length;
  const stats = [
    [fmtDate(data.updated), 'Last updated'],
    [`${done}/${data.tasks.length}`, 'Tasks done'],
    [data.parts.length, 'Parts'],
    [data.screenshots.length, 'Screenshots'],
  ];
  const m = data.milestone || {};
  $('#overview').append(ring, el('div', {},
    el('div', { class: 'label', text: 'Current milestone' }),
    el('h2', { text: m.name }),
    m.status ? el('p', { style: 'margin:6px 0 0;color:var(--dim)', text: m.next ? `${m.status} · Next: ${m.next}` : m.status }) : null,
    el('div', { class: 'hero-stats' }, ...stats.map(([v, l]) => el('div', { class: 'hero-stat' }, el('b', { text: v }), el('span', { text: l }))))));
}

function renderAreas(areas) {
  const box = $('#areas');
  const fills = [];
  for (const a of areas) {
    const fill = el('i');
    fills.push([fill, a.percent]);
    box.append(el('div', { class: a.percent < 50 ? 'area low' : 'area' },
      el('div', { class: 'area-top' }, el('h3', { text: a.name }), el('span', { class: 'pct', text: `${a.percent}%` })),
      el('div', { class: 'bar', role: 'progressbar', 'aria-label': a.name, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': a.percent }, fill),
      el('p', { text: a.status })));
  }
  requestAnimationFrame(() => requestAnimationFrame(() => fills.forEach(([f, p]) => (f.style.width = `${p}%`))));
}

const STATUS = { done: ['done', 'Done'], 'in progress': ['progress', 'In progress'], next: ['next', 'Next'] };

function renderTasks(tasks) {
  const order = { 'in progress': 0, next: 1, done: 2 };
  const sorted = [...tasks].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3) || b.date.localeCompare(a.date));
  $('#task-list').append(...sorted.map((t) => {
    const [cls, label] = STATUS[t.status] || ['next', t.status];
    return el('li', {}, el('time', { datetime: t.date, text: fmtDate(t.date) }), el('span', { text: t.title }), el('span', { class: `status ${cls}`, text: label }));
  }));
}

// ---- lightbox
const lb = { list: [], i: 0, opener: null };
function openLightbox(list, i, opener) {
  lb.list = list; lb.i = i; lb.opener = opener;
  $('#lightbox').hidden = false;
  document.body.style.overflow = 'hidden';
  showLightbox();
  $('#lb-close').focus();
}
function showLightbox() {
  const s = lb.list[lb.i];
  const img = $('#lb-img');
  img.src = s.file;
  img.alt = s.title || '';
  const cap = $('#lb-cap');
  cap.replaceChildren(el('b', { text: s.title || '' }), s.caption || '', el('span', { style: 'opacity:.6', text: `  ${lb.i + 1} / ${lb.list.length}` }));
  const multi = lb.list.length > 1;
  $('#lb-prev').hidden = !multi;
  $('#lb-next').hidden = !multi;
}
function stepLightbox(d) { lb.i = (lb.i + d + lb.list.length) % lb.list.length; showLightbox(); }
function closeLightbox() {
  $('#lightbox').hidden = true;
  document.body.style.overflow = '';
  $('#lb-img').removeAttribute('src');
  if (lb.opener) lb.opener.focus();
}
function initLightbox() {
  $('#lb-close').addEventListener('click', closeLightbox);
  $('#lb-prev').addEventListener('click', () => stepLightbox(-1));
  $('#lb-next').addEventListener('click', () => stepLightbox(1));
  $('#lightbox').addEventListener('click', (e) => { if (e.target.id === 'lightbox') closeLightbox(); });
  document.addEventListener('keydown', (e) => {
    if ($('#lightbox').hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
    else if (e.key === 'ArrowRight') stepLightbox(1);
  });
  let x0 = null;
  $('#lightbox').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  $('#lightbox').addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) stepLightbox(dx < 0 ? 1 : -1);
    x0 = null;
  });
}

function renderGallery(shots) {
  $('#shots').append(...shots.map((s, i) => {
    const btn = el('button', { class: 'shot', type: 'button', 'aria-label': `Open screenshot: ${s.title}` },
      el('span', { class: 'img' }, el('img', { src: s.file, alt: s.title, loading: 'lazy', width: 1600, height: 900 })),
      el('span', { class: 'cap' }, el('b', { text: s.title }), el('span', { text: s.caption })));
    btn.addEventListener('click', () => openLightbox(shots, i, btn));
    return btn;
  }));
}

function renderChangelog(changes, shots) {
  const byFile = new Map(shots.map((s) => [s.file, s]));
  const sorted = [...changes].sort((a, b) => b.date.localeCompare(a.date));
  $('#changes').append(...sorted.map((c) => {
    const body = Array.isArray(c.body) ? c.body : [c.body];
    const list = (c.screenshots || []).map((f) => byFile.get(f) || { file: f, title: '', caption: '' });
    const thumbs = list.length ? el('div', { class: 'thumbs' }, ...list.map((s, i) => {
      const b = el('button', { type: 'button', 'aria-label': `Open screenshot: ${s.title || s.file}` },
        el('img', { src: s.file, alt: s.title, loading: 'lazy' }));
      b.addEventListener('click', () => openLightbox(list, i, b));
      return b;
    })) : null;
    return el('article', { class: 'change' },
      el('header', {}, el('h3', { text: c.title }), el('time', { datetime: c.date, text: fmtDate(c.date) })),
      ...body.map((p) => el('p', { text: p })), thumbs);
  }));
}

function renderParts(parts, cats) {
  const colors = cats || {};
  const names = Object.keys(colors).length ? Object.keys(colors) : [...new Set(parts.map((p) => p.cat))];
  $('#part-count').textContent = `${parts.length} parts`;
  const grid = $('#part-grid');
  const cards = parts.map((p) => {
    const card = el('div', { class: 'part', title: p.desc, style: colors[p.cat] ? `--c:${colors[p.cat]}` : null },
      el('img', { src: `icons/${p.id}.png`, alt: '', loading: 'lazy', width: 88, height: 88 }),
      el('b', { text: p.name }), el('small', { text: p.cat }));
    card.dataset.cat = p.cat;
    return card;
  });
  grid.append(...cards);

  const filters = $('#part-filters');
  const chips = [];
  const select = (cat) => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === cat)));
    cards.forEach((c) => { c.hidden = cat !== 'All' && c.dataset.cat !== cat; });
  };
  for (const cat of ['All', ...names]) {
    const n = cat === 'All' ? parts.length : parts.filter((p) => p.cat === cat).length;
    const chip = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(cat === 'All'), style: colors[cat] ? `--c:${colors[cat]}` : null },
      cat === 'All' ? null : el('i'), `${cat} (${n})`);
    chip.dataset.cat = cat;
    chip.addEventListener('click', () => select(cat));
    chips.push(chip);
  }
  filters.append(...chips);
}

function renderReview(r) {
  const item = (g) => el('li', {}, el('b', { text: g.title }), el('span', { text: g.text }));
  $('#review-body').append(
    r.summary ? el('p', { class: 'summary', text: r.summary }) : null,
    el('div', { class: 'review-cols' },
      el('div', { class: 'gaps' }, el('h3', { text: 'Gaps' }), el('ul', {}, ...r.gaps.map(item))),
      el('div', { class: 'sugs' }, el('h3', { text: 'Suggestions' }), el('ul', {}, ...r.suggestions.map(item)))));
}

async function main() {
  initLightbox();
  let data;
  try {
    const res = await fetch('data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    $('main').prepend(el('p', { class: 'panel error', text: `Could not load data.json (${err.message}).` }));
    return;
  }
  renderHeader(data.project);
  renderOverview(data);
  renderAreas(data.areas);
  renderTasks(data.tasks);
  renderGallery(data.screenshots);
  renderChangelog(data.changelog, data.screenshots);
  renderParts(data.parts, data.categories);
  renderReview(data.review);
  $('#foot').append(
    el('span', { text: `${data.project.name} · built in ${data.project.engine || 'Godot'}` }),
    el('span', { text: `Updated ${fmtDate(data.updated)}` }));
}

main();
