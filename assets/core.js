import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { CFG } from './config.js?v=2';

export const sb = createClient(CFG.url, CFG.key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export const TYPES = {
  apartment: 'شقة', villa: 'فيلا', shop: 'محل تجاري',
  land: 'أرض', commercial: 'عقار تجاري', office: 'مكتب إداري'
};
export const PURPOSES = { sale: 'بيع', rent: 'إيجار' };
export const STATUS = { draft: 'مسودة', published: 'منشور', sold: 'تم البيع' };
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

export function typeIcon(t) {
  const paths = {
    apartment: '<path d="M4 20V9.5L12 4l8 5.5V20"/><path d="M9 20v-6h6v6"/>',
    villa: '<path d="M3 20V11l9-6 9 6v9"/><path d="M7 20v-5h4v5M15 20v-5h2v5"/><path d="M2 20h20"/>',
    shop: '<path d="M4 9h16v11H4z"/><path d="M3 9l2-4h14l2 4"/><path d="M9 20v-6h6v6"/>',
    land: '<path d="M3 19h18"/><path d="M6 19V9l6-4 6 4v10"/><path d="M9 19v-5h6v5"/>',
    commercial: '<path d="M4 20V6h9v14"/><path d="M13 20V11h7v9"/><path d="M7 9h3M7 12h3M7 15h3M16 14h1M16 17h1"/>',
    office: '<path d="M5 20V4h10v16"/><path d="M15 20V9h4v11"/><path d="M8 8h2M8 11h2M8 14h2M8 17h2"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">${paths[t] || paths.apartment}</svg>`;
}

export function phBlock(l) {
  return `<div class="ph">${typeIcon(l.property_type)}</div>`;
}

export function cardHTML(l) {
  const img = (l.images && l.images[0]) ? `<img src="${esc(l.images[0])}" alt="${esc(l.title)}" loading="lazy">` : phBlock(l);
  const sold = l.status === 'sold';
  return `<a class="card" href="property.html?id=${esc(l.id)}">
    <div class="card-media">${img}
      ${sold ? '<span class="card-sold">تم البيع</span>' : ''}
      ${l.featured && !sold ? '<span class="badge">مختار</span>' : ''}
    </div>
    <div class="card-body">
      <span class="card-type">${TYPES[l.property_type] || ''} · ${PURPOSES[l.purpose] || ''}</span>
      <h3>${esc(l.title)}</h3>
      <div class="card-meta">
        ${l.area ? `<span>${esc(l.area)}</span>` : ''}
        ${l.size_m2 ? `<span>${Number(l.size_m2)} م²</span>` : ''}
        ${l.bedrooms ? `<span>${l.bedrooms} غرف</span>` : ''}
      </div>
      <div class="card-foot">
        <span class="price">${priceLabel(l)}</span>
        ${l.code ? `<span class="note">${esc(l.code)}</span>` : ''}
      </div>
    </div>
  </a>`;
}

let officeCache = null;
export async function getOffice(force = false) {
  if (officeCache && !force) return officeCache;
  const { data } = await sb.from('offices').select('*').eq('id', 1).maybeSingle();
  officeCache = data || { id: 1, name: 'مكتب العقارات', phone: '', whatsapp: '', address: '', about: '', logo_url: '' };
  return officeCache;
}

export function applyOffice(o) {
  document.querySelectorAll('[data-office="name"]').forEach(el => { el.textContent = o.name || 'مكتب العقارات'; });
  document.title = document.title.replace('{office}', o.name || 'مكتب العقارات');
  const logo = document.querySelector('[data-office="logo"]');
  if (logo && o.logo_url) logo.innerHTML = `<img src="${esc(o.logo_url)}" alt="">`;
  document.querySelectorAll('[data-office="phone"]').forEach(el => {
    if (o.phone) { el.href = telHref(o.phone); el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="wa"]').forEach(el => {
    if (o.whatsapp) { el.href = waHref(o.whatsapp, 'السلام عليكم، عايز أستفسر عن عقار'); el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="address"]').forEach(el => { el.textContent = o.address || ''; });
  document.querySelectorAll('[data-office="about"]').forEach(el => { el.textContent = o.about || ''; });
  document.querySelectorAll('[data-office="email"]').forEach(el => {
    if (o.email) { el.href = 'mailto:' + o.email; el.textContent = o.email; el.hidden = false; } else el.hidden = true;
  });
  document.querySelectorAll('[data-office="map"]').forEach(el => {
    if (o.address) el.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.address + ' ' + (o.name || ''));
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

export const fmtDate = (s) => new Date(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
