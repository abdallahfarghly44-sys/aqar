import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CFG } from './config.js?v=4';

export const sb = createClient(CFG.url, CFG.key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export const TYPES = {
  apartment: 'شقة', villa: 'فيلا', shop: 'محل تجاري',
  land: 'أرض', commercial: 'عقار تجاري', office: 'مكتب إداري'
};
export const PURPOSES = { sale: 'بيع', rent: 'إيجار' };
export const STATUS = {
  draft: 'مسودة', available: 'متاح', sold: 'تم البيع',
  rented: 'تم التأجير', unavailable: 'غير متاح مؤقتًا'
};
export const TYPE_ORDER = ['apartment', 'villa', 'shop', 'land', 'commercial', 'office'];

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n) => new Intl.NumberFormat('en-US').format(Number(n || 0)) + ' ج.م';

export function priceLabel(l) {
  const base = money(l.price);
  if (l.purpose === 'rent') return base + (l.rent_period === 'year' ? ' <small>/ سنة</small>' : ' <small>/ شهر</small>');
  return base;
}

export function phoneDigits(p) {
  const d = String(p || '').replace(/[^\d+]/g, '');
  if (!d) return '';
  if (d.startsWith('+')) return d;
  if (d.startsWith('00')) return '+' + d.slice(2);
  if (d.startsWith('0')) return '+2' + d;
  return '+' + d;
}
export const telHref = (p) => 'tel:' + phoneDigits(p);
export const waHref = (p, text) => {
  const d = phoneDigits(p).replace('+', '');
  return 'https://wa.me/' + d + (text ? '?text=' + encodeURIComponent(text) : '');
};

const ICONS = {
  apartment: '<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9 20v-6h6v6"/>',
  villa: '<path d="M3 20V11l9-6 9 6v9"/><path d="M7 20v-5h4v5M15 20v-5h2v5"/><path d="M2 20h20"/>',
  shop: '<path d="M4 9h16v11H4z"/><path d="M3 9l2-4h14l2 4"/><path d="M9 20v-6h6v6"/>',
  land: '<path d="M3 19h18"/><path d="M6 19V9l6-4 6 4v10"/><path d="M9 19v-5h6v5"/>',
  commercial: '<path d="M4 20V6h9v14"/><path d="M13 20V11h7v9"/><path d="M7 9h3M7 12h3M7 15h3"/>',
  office: '<path d="M5 20V4h10v16"/><path d="M15 20V9h4v11"/><path d="M8 8h2M8 11h2M8 14h2"/>'
};
export function typeIcon(t) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${ICONS[t] || ICONS.apartment}</svg>`;
}
export const phBlock = (l) => `<div class="ph">${typeIcon(l.property_type)}</div>`;

const I = {
  area: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4"/><path d="M8 12h8"/></svg>',
  bed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 18v-6h18v6M3 18h18M6 12V8h12v4"/></svg>',
  bath: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M7 12V6a2 2 0 0 1 4 0"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7 2 2 0 0 1 6.5 3.5z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.5 15.2L2 22l4.9-1.4A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20zm4.5-5.9c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.7 1-.3.2-.5.1a6.5 6.5 0 0 1-1.9-1.2 7.2 7.2 0 0 1-1.3-1.7c-.1-.2 0-.3.1-.4l.4-.5c.1-.1.1-.2.2-.4s0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a1 1 0 0 0-.7.3A2.8 2.8 0 0 0 7.5 9a4.9 4.9 0 0 0 1 2.6 11 11 0 0 0 4.2 3.7c.6.2 1 .4 1.4.5a3.4 3.4 0 0 0 1.5.1 2.5 2.5 0 0 0 1.6-1.2 2 2 0 0 0 .1-1.2z"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8 15.8 6.2M8.2 13.2l7.6 4.6"/></svg>'
};
export { I as ICON };

export function cardHTML(l) {
  const img = (l.images && l.images[0]) ? `<img src="${esc(l.images[0])}" alt="${esc(l.title)}" loading="lazy">` : phBlock(l);
  const sold = ['sold', 'rented', 'unavailable'].includes(l.status);
  const tag = sold
    ? `<span class="tag tag-sold">${STATUS[l.status]}</span>`
    : `<span class="tag ${l.purpose === 'rent' ? 'tag-rent' : ''}">${l.purpose === 'rent' ? 'للإيجار' : 'للبيع'}</span>`;
  return `<a class="card" href="property.html?id=${esc(l.id)}">
    <div class="card-media">${img}${tag}${l.is_demo ? '<span class="tag" style="inset-inline-start:auto;inset-inline-end:12px;background:rgba(195,174,138,.95);color:#22201A">Demo</span>' : ''}</div>
    <div class="card-body">
      <span class="card-type">${TYPES[l.property_type] || ''}</span>
      <h3>${esc(l.title)}</h3>
      <div class="card-specs">
        ${l.area ? `<span>${I.pin}${esc(l.area)}</span>` : ''}
        ${l.size_m2 ? `<span>${I.area}${Number(l.size_m2)} م²</span>` : ''}
        ${l.bedrooms ? `<span>${I.bed}${l.bedrooms} غرف</span>` : ''}
        ${l.bathrooms ? `<span>${I.bath}${l.bathrooms} حمام</span>` : ''}
      </div>
      <div class="card-foot">
        <span class="price">${priceLabel(l)}</span>
        <span class="card-link">التفاصيل</span>
      </div>
    </div>
  </a>`;
}

let officeCache = null;
export async function getOffice(force = false) {
  if (officeCache && !force) return officeCache;
  const { data } = await sb.from('offices').select('*').eq('id', 1).maybeSingle();
  officeCache = data || { id: 1, name: 'المنصة ريل استيت', logo_en: 'REAL ESTATE' };
  return officeCache;
}

export function applyOffice(o) {
  document.querySelectorAll('[data-office="name"]').forEach(el => { el.textContent = o.name || ''; });
  document.querySelectorAll('[data-office="nameEn"]').forEach(el => { el.textContent = o.logo_en || 'REAL ESTATE'; });
  document.querySelectorAll('[data-office="heroEn"]').forEach(el => { el.textContent = o.hero_name_en || o.logo_en || ''; });
  document.querySelectorAll('[data-office="heroWords"]').forEach(el => { el.textContent = o.hero_words || ''; });
  document.title = document.title.replace('{office}', o.name || '');
  document.querySelectorAll('[data-office="logo"]').forEach(el => {
    if (o.logo_url) el.innerHTML = `<img src="${esc(o.logo_url)}" alt="${esc(o.name || '')}">`;
  });
  document.querySelectorAll('[data-office="phone"]').forEach(el => {
    if (o.phone) { el.href = telHref(o.phone); el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="wa"]').forEach(el => {
    if (o.whatsapp || o.phone) { el.href = waHref(o.whatsapp || o.phone, 'السلام عليكم، عايز أستفسر عن عقار'); el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="address"]').forEach(el => { el.textContent = o.address || ''; });
  document.querySelectorAll('[data-office="about"]').forEach(el => { el.textContent = o.about || ''; });
  document.querySelectorAll('[data-office="hours"]').forEach(el => { el.textContent = o.hours || ''; });
  document.querySelectorAll('[data-office="email"]').forEach(el => {
    if (o.email) { el.href = 'mailto:' + o.email; el.textContent = o.email; el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="map"]').forEach(el => {
    if (o.map_url) el.href = o.map_url;
    else if (o.address) el.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address);
  });
  const hero = document.getElementById('heroBg');
  if (hero && o.hero_url) hero.src = o.hero_url;
  // editable brand colours
  const root = document.documentElement.style;
  if (o.color_ink) root.setProperty('--ink', o.color_ink);
  if (o.color_sand) { root.setProperty('--gold', o.color_sand); }
  if (o.color_paper) root.setProperty('--paper', o.color_paper);
  // social
  [['facebook_url', 'fb'], ['instagram_url', 'ig'], ['tiktok_url', 'tt'], ['youtube_url', 'yt']].forEach(([k]) => {
    document.querySelectorAll(`[data-social="${k}"]`).forEach(el => {
      if (o[k]) { el.href = o[k]; el.hidden = false; } else el.hidden = true;
    });
  });
}

export async function bootOffice() {
  const o = await getOffice();
  applyOffice(o);
  return o;
}

export function nav() {
  const b = document.getElementById('burger');
  const n = document.getElementById('nav');
  if (b && n) b.addEventListener('click', () => {
    const open = n.classList.toggle('open');
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  const path = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('#nav a').forEach(a => {
    if (a.getAttribute('href') === path) a.setAttribute('aria-current', 'page');
  });
}

export async function getTeam() {
  const { data } = await sb.from('team_public').select('*').order('sort_order');
  return data || [];
}

export const fmtDate = (s) => new Date(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });

/* quiet motion: fade/rise on scroll */
export function reveal() {
  const els = document.querySelectorAll('.card, .sec-head, .panel, .type, .member, .why-item');
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  els.forEach((e, i) => {
    if (e.getBoundingClientRect().top < window.innerHeight * 0.98) { e.classList.add('in'); return; }
    e.classList.add('reveal');
    e.style.transitionDelay = (Math.min(i, 6) * 40) + 'ms';
    io.observe(e);
  });
}
const revealObserver = true;
