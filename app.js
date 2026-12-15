/* ===== Helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const money = n => new Intl.NumberFormat('en-US').format(n) + ' ج.م';
const byId = id => LISTINGS.find(l => l.id === id);
const telHref = () => 'tel:' + (SITE.phone || PLACEHOLDER_TEL);
const waHref = text =>
  'https://wa.me/' + (SITE.whatsapp || PLACEHOLDER_WA) + '?text=' + encodeURIComponent(text);

/* ===== Placeholder artwork (SVG, generated per listing) ===== */
const TONES = [
  { a: '#223B47', b: '#0E1A21', ac: '#C9A469' },
  { a: '#3A4A3F', b: '#141F1A', ac: '#D8C49B' },
  { a: '#4A3A31', b: '#1F1613', ac: '#E2CBAA' },
  { a: '#2B3B52', b: '#111A26', ac: '#BCC9D9' }
];

function art(kind, seed, w = 800, h = 600) {
  const t = TONES[Math.abs(seed) % TONES.length];
  let motif = '';
  if (kind === 'أرض') {
    motif =
      `<path d="M0 ${h * 0.72} H${w}" stroke="${t.ac}" stroke-width="1.5" opacity=".45"/>` +
      `<path d="M${w * 0.15} ${h * 0.72} L${w * 0.26} ${h * 0.55} H${w * 0.8} L${w * 0.88} ${h * 0.72} Z" fill="none" stroke="${t.ac}" stroke-width="1.4" opacity=".55" stroke-dasharray="10 8"/>` +
      `<path d="M${w * 0.38} ${h * 0.72} L${w * 0.45} ${h * 0.6}" stroke="${t.ac}" stroke-width="1" opacity=".3"/>` +
      `<path d="M${w * 0.65} ${h * 0.72} V${h * 0.58}" stroke="${t.ac}" stroke-width="1" opacity=".3"/>` +
      `<circle cx="${w * 0.19}" cy="${h * 0.66}" r="18" fill="${t.ac}" opacity=".16"/>` +
      `<circle cx="${w * 0.88}" cy="${h * 0.65}" r="24" fill="${t.ac}" opacity=".12"/>`;
  } else if (kind === 'محل') {
    const awn = [0, 1, 2, 3, 4, 5, 6]
      .map(i => `<path d="M${w * 0.17 + i * w * 0.095} ${h * 0.35} h${w * 0.095} l-${w * 0.018} ${h * 0.07} h-${w * 0.059} z" fill="${t.ac}" opacity="${i % 2 ? '.14' : '.26'}"/>`)
      .join('');
    motif =
      `<rect x="${w * 0.17}" y="${h * 0.42}" width="${w * 0.66}" height="${h * 0.36}" fill="none" stroke="${t.ac}" stroke-width="1.6" opacity=".5"/>` +
      awn +
      `<rect x="${w * 0.22}" y="${h * 0.5}" width="${w * 0.26}" height="${h * 0.28}" fill="${t.ac}" opacity=".12"/>` +
      `<rect x="${w * 0.53}" y="${h * 0.5}" width="${w * 0.26}" height="${h * 0.28}" fill="${t.ac}" opacity=".08"/>`;
  } else {
    let wins = '';
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        wins += `<rect x="${w * 0.27 + c * w * 0.125}" y="${h * 0.3 + r * h * 0.125}" width="${w * 0.078}" height="${h * 0.077}" fill="${t.ac}" opacity="${(r + c) % 3 ? '.1' : '.24'}"/>`;
      }
    }
    motif =
      `<rect x="${w * 0.24}" y="${h * 0.24}" width="${w * 0.52}" height="${h * 0.55}" fill="none" stroke="${t.ac}" stroke-width="1.6" opacity=".45"/>` +
      `<path d="M${w * 0.24} ${h * 0.24} L${w * 0.5} ${h * 0.13} L${w * 0.76} ${h * 0.24}" fill="none" stroke="${t.ac}" stroke-width="1.4" opacity=".4"/>` +
      wins;
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient>` +
    `<radialGradient id="v" cx="0.72" cy="0.15" r="0.95"><stop offset="0" stop-color="#fff" stop-opacity="0.13"/><stop offset="1" stop-color="#000" stop-opacity="0.28"/></radialGradient></defs>` +
    `<rect width="${w}" height="${h}" fill="url(#g)"/><g>${motif}</g><rect width="${w}" height="${h}" fill="url(#v)"/>` +
    `<text x="${w - 34}" y="${h - 30}" text-anchor="end" font-family="Tajawal, Arial, sans-serif" font-size="${Math.round(w / 34)}" fill="${t.ac}" fill-opacity="0.85" letter-spacing="1">صورة مؤقتة</text>` +
    `</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function imgFor(l, i = 0) {
  if (l.images && l.images[i]) return l.images[i];
  if (l.image && i === 0) return l.image;
  const seed = (l.id.charCodeAt(2) || 3) + i * 2;
  return art(l.type, seed);
}

/* ===== Site values ===== */
function fillSite() {
  $$('[data-site]').forEach(el => {
    const v = (SITE[el.dataset.site] || '').trim();
    if (v) { el.textContent = v; el.classList.remove('ph'); }
    else { el.textContent = el.dataset.label || el.textContent; el.classList.add('ph'); }
  });
  $$('[data-tel]').forEach(a => a.setAttribute('href', telHref()));
  $$('[data-phone-text]').forEach(el => {
    const v = (SITE.phoneDisplay || SITE.phone || '').trim();
    el.textContent = v || el.dataset.label || '0100 000 0000';
    el.classList.toggle('ph', !v);
  });
  $$('[data-wa]').forEach(a => a.setAttribute('href', waHref('السلام عليكم، عايز أستفسر عن عقار.')));
  const missing = ['officeName', 'area', 'phone', 'whatsapp'].some(k => !(SITE[k] || '').trim());
  $('#demoBar').hidden = !missing;
  $('#year').textContent = new Date().getFullYear();
}

/* ===== Cards ===== */
function cardHTML(l) {
  const wa = waHref(`السلام عليكم، مهتم بالعقار: ${l.title} (كود ${l.id}) — ${money(l.price)}. ممكن تفاصيل أكتر؟`);
  return `<article class="card reveal">
    <a class="card-media" href="#/listing/${l.id}" aria-label="${l.title}">
      <img src="${imgFor(l)}" alt="${l.title} — صورة مؤقتة" loading="lazy" width="800" height="600">
      <span class="tag tag-purpose">${l.purpose}</span>
      <span class="tag tag-type">${l.type}</span>
    </a>
    <div class="card-body">
      <h3 class="card-title"><a href="#/listing/${l.id}">${l.title}</a></h3>
      <p class="card-loc">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>
        ${l.region} · ${l.address}
      </p>
      <ul class="specs">
        <li>${l.size} م²</li>
        ${l.rooms ? `<li>${l.rooms} غرف</li>` : ''}
        ${l.baths ? `<li>${l.baths} حمام</li>` : ''}
        <li>كود ${l.id}</li>
      </ul>
      <div class="card-foot">
        <div class="price">${money(l.price)}${l.purpose === 'للإيجار' ? '<small> / شهر</small>' : ''}</div>
        <div class="card-actions">
          <a class="btn btn-ghost btn-sm" href="#/listing/${l.id}">تفاصيل</a>
          <a class="icon-btn" href="${wa}" target="_blank" rel="noopener" aria-label="واتساب بخصوص ${l.title}">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2zm0 2a7.9 7.9 0 1 1-4 14.7l-.4-.2-3 .8.8-2.9-.2-.4A7.9 7.9 0 0 1 12 4z"/></svg>
          </a>
        </div>
      </div>
    </div>
  </article>`;
}

/* ===== Home ===== */
function renderHome() {
  const feat = LISTINGS.filter(l => l.featured).slice(0, 4);
  const rest = LISTINGS.filter(l => !feat.includes(l));
  const list = feat.concat(rest).slice(0, 4);
  $('#featured').innerHTML = list.map(cardHTML).join('');
  $('#statCount').textContent = LISTINGS.length;
  $('#statRegions').textContent = new Set(LISTINGS.map(l => l.region)).size;
  const years = (SITE.since || '').trim();
  if (years) {
    $('#aboutYears').textContent = (new Date().getFullYear() - parseInt(years, 10)) + '+';
  } else {
    $('#aboutYears').textContent = 'خبرة';
    $('#aboutYears').nextElementSibling.textContent = 'في السوق العقاري';
  }
  $('#aboutImg').src = art('شقة', 3, 700, 780);
  $('#aboutImg2').src = art('محل', 1, 700, 780);
  const hv = list[0];
  if (hv) {
    $('#heroImg').src = art(hv.type, 0, 720, 810);
    $('#hvTitle').textContent = hv.title;
    $('#hvMeta').textContent = hv.size + ' م² · ' + hv.region + ' · ' + money(hv.price);
  }
  observeReveals();
}

/* ===== Listings ===== */
const filters = { type: '', purpose: '', region: '', min: null, max: null, sort: 'new' };

function regionOptions(select) {
  const regions = [...new Set(LISTINGS.map(l => l.region))];
  select.innerHTML = '<option value="">كل المناطق</option>' + regions.map(r => `<option>${r}</option>`).join('');
}

function applyFilters() {
  let out = LISTINGS.filter(l => {
    if (filters.type && l.type !== filters.type) return false;
    if (filters.purpose && l.purpose !== filters.purpose) return false;
    if (filters.region && l.region !== filters.region) return false;
    if (filters.min != null && l.price < filters.min) return false;
    if (filters.max != null && l.price > filters.max) return false;
    return true;
  });
  if (filters.sort === 'low') out.sort((a, b) => a.price - b.price);
  if (filters.sort === 'high') out.sort((a, b) => b.price - a.price);
  if (filters.sort === 'big') out.sort((a, b) => b.size - a.size);
  return out;
}

function renderListings() {
  const out = applyFilters();
  $('#listingGrid').innerHTML = out.map(cardHTML).join('');
  $('#listingGrid').hidden = out.length === 0;
  $('#emptyState').hidden = out.length > 0;
  $('#resultsCount').innerHTML = `<b>${out.length}</b> ${out.length === 1 ? 'عقار مطابق' : 'عقارات مطابقة'}`;
  observeReveals();
}

function syncChips() {
  $$('#typeChips .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.type === filters.type)));
  $$('#purposeChips .chip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.purpose === filters.purpose)));
  $('#f-region').value = filters.region;
  $('#f-min').value = filters.min == null ? '' : filters.min;
  $('#f-max').value = filters.max == null ? '' : filters.max;
  $('#f-sort').value = filters.sort;
}

function readFilters() {
  const min = $('#f-min').value.trim();
  const max = $('#f-max').value.trim();
  filters.min = min === '' ? null : Number(min);
  filters.max = max === '' ? null : Number(max);
  filters.region = $('#f-region').value;
  filters.sort = $('#f-sort').value;
}

function bindListings() {
  $$('#typeChips .chip').forEach(b => b.addEventListener('click', () => { filters.type = b.dataset.type; renderListings(); }));
  $$('#purposeChips .chip').forEach(b => b.addEventListener('click', () => { filters.purpose = b.dataset.purpose; renderListings(); }));
  ['f-region', 'f-min', 'f-max', 'f-sort'].forEach(id => {
    $('#' + id).addEventListener('input', () => { readFilters(); renderListings(); });
    $('#' + id).addEventListener('change', () => { readFilters(); renderListings(); });
  });
  const reset = () => {
    filters.type = ''; filters.purpose = ''; filters.region = ''; filters.min = null; filters.max = null; filters.sort = 'new';
    syncChips(); renderListings();
  };
  $('#resetFilters').addEventListener('click', reset);
  $('#emptyReset').addEventListener('click', reset);
}

/* ===== Detail ===== */
function renderDetail(id) {
  const l = byId(id);
  if (!l) { location.hash = '#/listings'; return; }
  const wa = waHref(`السلام عليكم، مهتم بالعقار: ${l.title} (كود ${l.id}) — ${money(l.price)}. عايز أعرف تفاصيل أكتر وأحجز معاينة.`);
  const gal = [0, 1, 2, 3].map(i => imgFor(l, i));
  const specs = [
    ['المساحة', l.size + ' م²'],
    ['النوع', l.type],
    ['الغرض', l.purpose],
    ['الغرف', l.rooms ? l.rooms : '—'],
    ['الحمامات', l.baths ? l.baths : '—'],
    ['الدور', l.floor || '—']
  ].map(([k, v]) => `<div class="spec"><small>${k}</small><strong>${v}</strong></div>`).join('');

  const similar = LISTINGS.filter(x => x.type === l.type && x.id !== l.id).slice(0, 3);

  $('#detailBody').innerHTML = `
    <div class="crumb"><a href="#/home">الرئيسية</a><span>/</span><a href="#/listings">العقارات</a><span>/</span><span>${l.title}</span></div>
    <div class="detail-top">
      <div>
        <div class="gallery-main"><img id="galMain" src="${gal[0]}" alt="${l.title} — صورة مؤقتة 1"></div>
        <div class="thumbs">
          ${gal.map((g, i) => `<button class="thumb" type="button" data-i="${i}" aria-current="${i === 0}" aria-label="صورة ${i + 1}"><img src="${g}" alt="صورة مؤقتة ${i + 1}"></button>`).join('')}
        </div>
        <div class="spec-grid">${specs}</div>
        <h2 class="sec-t">عن العقار</h2>
        <p class="body">${l.desc}</p>
        <h2 class="sec-t">المميزات</h2>
        <ul class="feat">${l.features.map(f => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>${f}</li>`).join('')}</ul>
        <p class="form-note" style="margin-top:18px">الصور والبيانات دي للعرض — بتُستبدل بصور العقار الحقيقية وبياناته.</p>
      </div>
      <aside class="buy-card">
        <div class="buy-price">${money(l.price)}${l.purpose === 'للإيجار' ? '<small> / شهر</small>' : ''}</div>
        <div class="buy-code">كود العقار: ${l.id} · ${l.region}</div>
        <div class="buy-acts">
          <a class="btn btn-wa btn-block" href="${wa}" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a9.9 9.9 0 0 0-8.5 15L2 22l5.2-1.4A9.9 9.9 0 1 0 12 2zm0 2a7.9 7.9 0 1 1-4 14.7l-.4-.2-3 .8.8-2.9-.2-.4A7.9 7.9 0 0 1 12 4z"/></svg>
            اسأل على واتساب
          </a>
          <a class="btn btn-dark btn-block" data-tel href="${telHref()}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z"/></svg>
            اتصل بينا
          </a>
        </div>
        <p class="buy-note">معاينة مجانية · رد في نفس اليوم</p>
      </aside>
    </div>
    ${similar.length ? `<section class="sec-tight"><div class="sec-hd"><div><div class="kicker">ممكن يعجبك</div><h2>عقارات شبهه</h2></div></div><div class="grid">${similar.map(cardHTML).join('')}</div></section>` : ''}
  `;

  $('#mctaWa').setAttribute('href', wa);
  $('#mctaWa').setAttribute('target', '_blank');
  $('#mctaWa').setAttribute('rel', 'noopener');
  $$('#detailBody .thumb').forEach(b => b.addEventListener('click', () => {
    $$('#detailBody .thumb').forEach(x => x.setAttribute('aria-current', 'false'));
    b.setAttribute('aria-current', 'true');
    $('#galMain').src = gal[Number(b.dataset.i)];
  }));
  observeReveals();
}

/* ===== Router ===== */
const VIEWS = ['home', 'listings', 'detail', 'about', 'contact'];

function route() {
  const raw = (location.hash || '#/home').replace(/^#\/?/, '');
  let [name, arg] = raw.split('/');
  if (name === 'listing') name = 'detail';
  const view = VIEWS.includes(name) ? name : 'home';

  VIEWS.forEach(v => { $('#view-' + v).hidden = v !== view; });
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.route === (view === 'detail' ? 'listings' : view)));
  $('#nav').classList.remove('open');
  $('#burger').setAttribute('aria-expanded', 'false');
  $('#mcta').hidden = view !== 'detail';
  document.body.classList.toggle('detail-open', view === 'detail');

  if (view === 'home') {
    document.title = 'عقارات — بيع وإيجار شقق وأراضي ومحلات';
    renderHome();
  } else if (view === 'listings') {
    document.title = 'العقارات المتاحة — عقارات';
    syncChips();
    renderListings();
  } else if (view === 'detail') {
    renderDetail(arg);
    const l = byId(arg);
    document.title = (l ? l.title + ' — ' : '') + 'عقارات';
  } else if (view === 'about') {
    document.title = 'عن المكتب — عقارات';
    $('#aboutImg2').src = art('محل', 1, 700, 780);
  } else {
    document.title = 'اتصل بنا — عقارات';
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* ===== Reveal ===== */
let io = null;
function observeReveals() {
  const els = $$('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  if (!io) {
    io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0.06 });
  }
  els.forEach(e => io.observe(e));
}

/* ===== Init ===== */
document.addEventListener('DOMContentLoaded', () => {
  fillSite();
  regionOptions($('#q-region'));
  regionOptions($('#f-region'));
  bindListings();

  $('#quickSearch').addEventListener('submit', e => {
    e.preventDefault();
    filters.type = $('#q-type').value;
    filters.region = $('#q-region').value;
    const mn = $('#q-min').value.trim(), mx = $('#q-max').value.trim();
    filters.min = mn === '' ? null : Number(mn);
    filters.max = mx === '' ? null : Number(mx);
    filters.purpose = '';
    filters.sort = 'new';
    location.hash = '#/listings';
  });

  $('#burger').addEventListener('click', () => {
    const open = $('#nav').classList.toggle('open');
    $('#burger').setAttribute('aria-expanded', String(open));
  });

  $('#leadForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#l-name').value.trim();
    const phone = $('#l-phone').value.trim();
    const type = $('#l-type').value;
    const budget = $('#l-budget').value.trim();
    const msg = $('#l-msg').value.trim();
    const text = `السلام عليكم، أنا ${name}. تليفوني ${phone}. بدور على: ${type}.` +
      (budget ? ` الميزانية: ${budget}.` : '') + (msg ? ` ${msg}` : '');
    window.open(waHref(text), '_blank', 'noopener');
  });

  window.addEventListener('hashchange', route);
  route();
});
