import { sb, TYPES, TYPE_ORDER, PURPOSES, STATUS, esc, money, applyOffice, getOffice } from '../assets/core.js?v=3';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const VIEWS = ['boot', 'view-auth', 'view-forgot', 'view-signup', 'view-recover', 'view-pending', 'view-app'];
const show = (id) => VIEWS.forEach(v => { const el = document.getElementById(v); if (el) el.hidden = v !== id; });

let me = null, profile = null, office = null, listings = [], people = [], enquiries = [];
let editing = null, tab = 'listings';

const ROLE_LABEL = { admin: 'مدير عام', manager: 'شريك / إدارة', sales: 'مبيعات', pending: 'بانتظار التفعيل' };
const can = (what) => ({
  manageOffice: ['admin', 'manager'].includes(profile?.role),
  users: profile?.role === 'admin',
  enquiries: ['admin', 'manager'].includes(profile?.role),
  allListings: ['admin', 'manager'].includes(profile?.role),
  assignAgent: ['admin', 'manager'].includes(profile?.role)
}[what]);

function toast(msg) {
  const d = document.createElement('div');
  d.className = 'alert alert-err';
  d.style.cssText = 'position:fixed;inset-inline:16px;bottom:16px;z-index:99;max-width:520px;margin:auto;box-shadow:var(--sh)';
  d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 5000);
}

function arError(m = '') {
  if (/Invalid login credentials/i.test(m)) return 'البريد أو كلمة السر غلط.';
  if (/Email not confirmed/i.test(m)) return 'لازم تأكيد البريد الأول.';
  if (/User already registered/i.test(m)) return 'البريد ده مسجّل قبل كده.';
  if (/Password should be at least/i.test(m)) return 'كلمة السر قصيرة (8 حروف على الأقل).';
  if (/rate limit|too many/i.test(m)) return 'محاولات كتير. استنى شوية وجرّب تاني.';
  if (/row-level security|permission denied/i.test(m)) return 'مالكش صلاحية تعمل ده.';
  if (/duplicate key/i.test(m)) return 'فيه حاجة مكررة.';
  return m || 'حصل خطأ. جرّب تاني.';
}

sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') show('view-recover'); });

async function boot() {
  if (location.hash.includes('type=recovery')) { show('view-recover'); return; }
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { show('view-auth'); return; }
  await loadMe();
}

async function loadMe() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { show('view-auth'); return; }
  me = user;
  const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  profile = data || { id: user.id, email: user.email, role: 'pending', full_name: '', phone: '' };
  office = await getOffice(true);
  applyOffice(office);
  if (profile.role === 'pending' || profile.active === false) { show('view-pending'); return; }
  show('view-app');
  $('#whoName').textContent = profile.full_name || me.email;
  $('#whoRole').textContent = ROLE_LABEL[profile.role] || profile.role;
  $('#tabOfficeBtn').hidden = !can('manageOffice');
  $('#tabActivityBtn').hidden = false;
  $('#tabUsersBtn').hidden = !can('users');
  $('#nEnq').hidden = !can('enquiries');
  $('#tabEnqBtn').hidden = !can('enquiries');
  await loadListings();
  if (can('enquiries')) loadEnquiries();
  if (can('users')) loadPeople();
  const av = document.getElementById('whoAv');
  if (av) av.textContent = (profile.full_name || me.email || '?').trim().charAt(0);
  go(tab);
}

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button'), msg = $('#loginMsg');
  btn.disabled = true; msg.innerHTML = '';
  const { error } = await sb.auth.signInWithPassword({ email: $('#li-email').value.trim(), password: $('#li-pass').value });
  btn.disabled = false;
  if (error) { msg.innerHTML = `<div class="alert alert-err">${esc(arError(error.message))}</div>`; return; }
  await loadMe();
});

$('#forgotForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#forgotMsg'); msg.innerHTML = '';
  const { error } = await sb.auth.resetPasswordForEmail($('#fp-email').value.trim(), {
    redirectTo: location.origin + '/aqar/dashboard/'
  });
  msg.innerHTML = error
    ? `<div class="alert alert-err">${esc(arError(error.message))}</div>`
    : `<div class="alert alert-ok">لو البريد ده مسجّل عندنا، هيوصلك لينك خلال دقيقة. شوف الـ Spam كمان.</div>`;
});

$('#signupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#signupMsg'); msg.innerHTML = '';
  const { data, error } = await sb.auth.signUp({
    email: $('#su-email').value.trim(),
    password: $('#su-pass').value,
    options: { data: { full_name: $('#su-name').value.trim(), phone: $('#su-phone').value.trim() } }
  });
  if (error) { msg.innerHTML = `<div class="alert alert-err">${esc(arError(error.message))}</div>`; return; }
  if (data.session) { await loadMe(); return; }
  msg.innerHTML = `<div class="alert alert-ok">تم إنشاء الحساب. اطلب من المدير يفعّله.</div>`;
});

$('#recoverForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = $('#recoverMsg'); msg.innerHTML = '';
  if ($('#rc-pass').value !== $('#rc-pass2').value) { msg.innerHTML = `<div class="alert alert-err">كلمتين السر مش متطابقين.</div>`; return; }
  const { error } = await sb.auth.updateUser({ password: $('#rc-pass').value });
  if (error) { msg.innerHTML = `<div class="alert alert-err">${esc(arError(error.message))}</div>`; return; }
  msg.innerHTML = `<div class="alert alert-ok">تم. جاري الدخول…</div>`;
  history.replaceState(null, '', location.pathname);
  setTimeout(loadMe, 700);
});

$('#toForgot').addEventListener('click', () => show('view-forgot'));
$('#toSignup').addEventListener('click', () => show('view-signup'));
$$('[data-back]').forEach(b => b.addEventListener('click', () => show('view-auth')));
$('#pendingOut').addEventListener('click', async () => { await sb.auth.signOut(); show('view-auth'); });
$('#logout').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

function go(name) {
  tab = name;
  $$('.nav-i[data-tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name ? 'true' : 'false'));
  document.getElementById('side')?.classList.remove('open');
  ['listings', 'enquiries', 'activity', 'office', 'users', 'account'].forEach(t => {
    const el = document.getElementById('tab-' + t);
    if (el) el.hidden = t !== name;
  });
  if (name === 'office') renderOfficeFull();
  if (name === 'users') renderPeople();
  if (name === 'enquiries') renderEnquiries();
  if (name === 'account') renderAccount();
  if (name === 'activity') renderActivity();
  if (name === 'listings') renderListings();
}
$$('.nav-i[data-tab]').forEach(t => t.addEventListener('click', () => go(t.dataset.tab)));
document.getElementById('menuBtn')?.addEventListener('click', () => document.getElementById('side').classList.toggle('open'));
if (profile && profile.full_name) { const av = document.getElementById('whoAv'); if (av) av.textContent = profile.full_name.trim().charAt(0); }


/* ---------------- listings ---------------- */
async function loadListings() {
  let q = sb.from('listings').select('*').order('created_at', { ascending: false });
  if (!can('allListings')) q = q.eq('agent_id', me.id);
  const { data, error } = await q;
  if (error) { toast(arError(error.message)); return; }
  listings = data || [];
}

function renderListings() {
  const el = document.getElementById('tab-listings');
  const mine = !can('allListings');
  const pub = listings.filter(l => l.status === 'available').length;
  const sold = listings.filter(l => l.status === 'sold').length;
  const draft = listings.filter(l => l.status === 'draft').length;
  const demo = listings.filter(l => l.is_demo).length;

  el.innerHTML = `
    <div class="view-hd">
      <div><h1>${mine ? 'عقاراتي' : 'العقارات'}</h1><p>${mine ? 'العقارات اللي انت مسؤول عنها' : 'كل عقارات المكتب'}</p></div>
      <button class="btn btn-sand btn-sm" id="newListing">+ عقار جديد</button>
    </div>
    <div class="stats">
      <div class="stat"><b>${listings.length}</b><span>إجمالي</span></div>
      <div class="stat"><b>${pub}</b><span>متاح</span></div>
      <div class="stat"><b>${draft}</b><span>مسودة</span></div>
      <div class="stat"><b>${sold}</b><span>تم البيع</span></div>
    </div>
    ${demo ? `<div class="alert" style="background:#FFF8E9;border:1px solid #EFE0BE;color:#7A5A16;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:14px">
      <span>فيه ${demo} عقار تجريبي للعرض بس. احذفهم بزر واحد قبل ما تعرض الموقع على الناس.</span>
      ${can('manageOffice') ? '<button class="mini" id="delDemo">احذف العقارات التجريبية</button>' : ''}
    </div>` : ''}
    <div id="editorHost"></div>
    <div id="listHost"></div>`;

  $('#newListing').addEventListener('click', () => openEditor(null));
  const dd = $('#delDemo');
  if (dd) dd.addEventListener('click', async () => {
    if (!confirm('هيتم حذف كل العقارات التجريبية. متأكد؟')) return;
    const { error } = await sb.from('listings').delete().eq('is_demo', true);
    if (error) return toast(arError(error.message));
    await loadListings(); renderListings();
  });

  const host = $('#listHost');
  if (!listings.length) {
    host.innerHTML = `<div class="empty"><b>مفيش عقارات لسه</b>ابدأ بإضافة أول عقار.</div>`;
    return;
  }
  host.innerHTML = listings.map(l => `
    <div class="row" data-id="${l.id}">
      <div class="row-thumb">${l.images?.[0] ? `<img src="${esc(l.images[0])}" alt="">` : ''}</div>
      <div class="row-main">
        <b>${esc(l.title)}</b>
        <span>${TYPES[l.property_type]} · ${PURPOSES[l.purpose]} · ${money(l.price)} · ${esc(l.code || '')}${l.agent_name ? ' · ' + esc(l.agent_name) : ''}</span>
      </div>
      <span class="pill pill-${l.status}">${STATUS[l.status]}</span>
      <div class="row-acts">
        <button class="mini" data-act="edit">تعديل</button>
        ${l.status === 'available' ? `<button class="mini" data-act="sold">تم البيع</button><button class="mini" data-act="draft">إخفاء</button>` : ''}
        ${l.status === 'sold' ? `<button class="mini" data-act="publish">إرجاع للإتاحة</button>` : ''}
        ${l.status === 'unavailable' ? `<button class="mini" data-act="publish">إتاحة</button>` : ''}
        ${l.status === 'draft' ? `<button class="mini" data-act="publish">نشر</button>` : ''}
        <button class="mini mini-del" data-act="del">حذف</button>
      </div>
    </div>`).join('');

  host.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const id = b.closest('.row').dataset.id;
    const act = b.dataset.act;
    if (act === 'edit') { const l = listings.find(x => x.id === id); return openEditor(l); }
    if (act === 'del') {
      if (!confirm('حذف العقار نهائي؟')) return;
      const { error } = await sb.from('listings').delete().eq('id', id);
      if (error) return toast(arError(error.message));
      await loadListings(); renderListings(); return;
    }
    const status = act === 'sold' ? 'sold' : act === 'draft' ? 'draft' : 'available';
    const { error } = await sb.from('listings').update({ status }).eq('id', id);
    if (error) return toast(arError(error.message));
    await loadListings(); renderListings();
  });
}

function openEditor(l) {
  editing = l ? { ...l, images: [...(l.images || [])] } : {
    title: '', description: '', property_type: 'apartment', purpose: 'sale', city: 'القاهرة', area: '', address: '',
    price: '', rent_period: 'month', size_m2: '', bedrooms: '', bathrooms: '', floor: '', finishing: '',
    features: [], images: [], status: 'draft', featured: false, agent_id: me.id
  };
  const isNew = !l;
  const host = $('#editorHost');
  host.innerHTML = `
  <div class="editor">
    <h2>${isNew ? 'عقار جديد' : 'تعديل: ' + esc(editing.title)}</h2>
    <form id="listingForm">
      <div class="form-grid">
        <div class="field full"><label>عنوان العقار</label><input name="title" required value="${esc(editing.title)}" placeholder="مثال: شقة 3 غرف في المعادي"></div>
        <div class="field"><label>نوع العقار</label><select name="property_type">${TYPE_ORDER.map(t => `<option value="${t}" ${editing.property_type === t ? 'selected' : ''}>${TYPES[t]}</option>`).join('')}</select></div>
        <div class="field"><label>الغرض</label><select name="purpose"><option value="sale" ${editing.purpose === 'sale' ? 'selected' : ''}>بيع</option><option value="rent" ${editing.purpose === 'rent' ? 'selected' : ''}>إيجار</option></select></div>
        <div class="field"><label>السعر (ج.م)</label><input name="price" type="number" inputmode="numeric" required value="${esc(editing.price)}"></div>
        <div class="field" id="rentPeriodWrap"><label>الإيجار</label><select name="rent_period"><option value="month" ${editing.rent_period === 'month' ? 'selected' : ''}>في الشهر</option><option value="year" ${editing.rent_period === 'year' ? 'selected' : ''}>في السنة</option></select></div>
        <div class="field"><label>المنطقة</label><input name="area" value="${esc(editing.area || '')}" placeholder="المعادي"></div>
        <div class="field"><label>المدينة</label><input name="city" value="${esc(editing.city || '')}"></div>
        <div class="field full"><label>العنوان التفصيلي (اختياري)</label><input name="address" value="${esc(editing.address || '')}"></div>
        <div class="field"><label>المساحة (م²)</label><input name="size_m2" type="number" value="${esc(editing.size_m2 || '')}"></div>
        <div class="field"><label>غرف النوم</label><input name="bedrooms" type="number" value="${esc(editing.bedrooms || '')}"></div>
        <div class="field"><label>الحمامات</label><input name="bathrooms" type="number" value="${esc(editing.bathrooms || '')}"></div>
        <div class="field"><label>الدور</label><input name="floor" value="${esc(editing.floor || '')}" placeholder="الثالث"></div>
        <div class="field"><label>التشطيب</label><input name="finishing" value="${esc(editing.finishing || '')}" placeholder="سوبر لوكس"></div>
        <div class="field full"><label>مميزات (افصل بفاصلة)</label><input name="features" value="${esc((editing.features || []).join('، '))}" placeholder="أسانسير، جراج، حديقة"></div>
        <div class="field full"><label>الوصف</label><textarea name="description" style="min-height:110px">${esc(editing.description || '')}</textarea></div>
        ${can('assignAgent') ? `<div class="field"><label>المسؤول عن العقار</label><select name="agent_id" id="agentSel"><option value="">— بدون —</option></select></div>` : ''}
        <div class="field"><label>الحالة</label><select name="status">
          <option value="draft" ${editing.status === 'draft' ? 'selected' : ''}>مسودة (مش ظاهر)</option>
          <option value="available" ${editing.status === 'available' ? 'selected' : ''}>متاح</option>
          <option value="rented" ${editing.status === 'rented' ? 'selected' : ''}>تم التأجير</option>
          <option value="unavailable" ${editing.status === 'unavailable' ? 'selected' : ''}>غير متاح مؤقتًا</option>
          <option value="sold" ${editing.status === 'sold' ? 'selected' : ''}>تم البيع</option>
        </select></div>
        <div class="field full"><label class="switch"><input type="checkbox" name="featured" ${editing.featured ? 'checked' : ''}> عقار مميز (يظهر الأول)</label></div>
        <div class="field full">
          <label>الصور</label>
          <label class="upload" id="dropZone">
            <input type="file" accept="image/*" multiple id="fileInput">
            <div style="font-weight:600">اضغط لاختيار صور</div>
            <div class="note">هيتم ضغطها تلقائيًا قبل الرفع</div>
          </label>
          <div class="thumbs" id="thumbs"></div>
        </div>
      </div>
      <div class="save-bar">
        <button class="btn btn-sand" type="submit">حفظ</button>
        <button class="btn btn-ghost" type="button" id="cancelEdit">إلغاء</button>
        <span class="saving" id="saveMsg"></span>
      </div>
    </form>
  </div>`;
  host.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (can('assignAgent')) {
    const sel = $('#agentSel');
    const rows = people.length ? Promise.resolve(people) : loadPeople().then(() => people);
    rows.then(list => {
      sel.innerHTML = `<option value="">— بدون —</option>` + list.filter(p => ['sales', 'manager', 'admin'].includes(p.role))
        .map(p => `<option value="${p.id}" ${editing.agent_id === p.id ? 'selected' : ''}>${esc(p.full_name || p.email)}</option>`).join('');
    });
  }

  const syncRent = () => { $('#rentPeriodWrap').hidden = $('[name=purpose]').value !== 'rent'; };
  $('[name=purpose]').addEventListener('change', syncRent); syncRent();

  const drawThumbs = () => {
    $('#thumbs').innerHTML = editing.images.map((u, i) => `<div class="t"><img src="${esc(u)}" alt=""><button type="button" data-i="${i}" aria-label="حذف">×</button></div>`).join('');
  };
  drawThumbs();
  $('#thumbs').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    editing.images.splice(+b.dataset.i, 1); drawThumbs();
  });

  $('#fileInput').addEventListener('change', async (e) => {
    const files = [...e.target.files]; if (!files.length) return;
    const msg = $('#saveMsg'); msg.textContent = 'بيرفع الصور…';
    for (const f of files) {
      try { editing.images.push(await uploadImage(f)); drawThumbs(); }
      catch (err) { toast('فشل رفع صورة'); }
    }
    msg.textContent = ''; e.target.value = '';
  });

  $('#cancelEdit').addEventListener('click', () => { editing = null; host.innerHTML = ''; });

  $('#listingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, msg = $('#saveMsg'), btn = f.querySelector('button[type=submit]');
    btn.disabled = true; msg.textContent = 'بيحفظ…';
    const val = n => f.elements[n] ? f.elements[n].value.trim() : '';
    const num = n => val(n) === '' ? null : Number(val(n));
    const payload = {
      title: val('title'), description: val('description'),
      property_type: val('property_type'), purpose: val('purpose'),
      city: val('city'), area: val('area'), address: val('address'),
      price: Number(val('price') || 0),
      rent_period: val('purpose') === 'rent' ? val('rent_period') : null,
      size_m2: num('size_m2'), bedrooms: num('bedrooms'), bathrooms: num('bathrooms'),
      floor: val('floor'), finishing: val('finishing'),
      features: val('features').split(/[,،]/).map(s => s.trim()).filter(Boolean),
      images: editing.images, status: val('status'),
      featured: f.elements['featured'].checked,
      agent_id: can('assignAgent') ? (val('agent_id') || null) : me.id
    };
    let error;
    if (editing.id) ({ error } = await sb.from('listings').update(payload).eq('id', editing.id));
    else ({ error } = await sb.from('listings').insert(payload));
    btn.disabled = false;
    if (error) { msg.textContent = ''; toast(arError(error.message)); return; }
    editing = null; host.innerHTML = '';
    await loadListings(); renderListings();
  });
}

async function uploadImage(file) {
  const blob = await compress(file);
  const path = `${me.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('media').getPublicUrl(path).data.publicUrl;
}

function compress(file, max = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width: w, height: h } = img;
      if (Math.max(w, h) > max) { const r = max / Math.max(w, h); w = Math.round(w * r); h = Math.round(h * r); }
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      c.toBlob(b => b ? resolve(b) : reject(new Error('compress')), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('read')); };
    img.src = url;
  });
}

/* ---------------- office ---------------- */
function renderOffice() {
  const el = document.getElementById('tab-office');
  if (!can('manageOffice')) { el.innerHTML = `<div class="empty"><b>مش متاح</b>الصفحة دي للإدارة بس.</div>`; return; }
  const o = office;
  el.innerHTML = `
    <div class="view-hd"><div><h1>بيانات المكتب</h1><p>الاسم والعنوان والأرقام اللي بتظهر في الموقع</p></div></div>
    <div class="editor">
      <form id="officeForm">
        <div class="form-grid">
          <div class="field full"><label>اسم المكتب</label><input name="name" value="${esc(o.name || '')}" required></div>
          <div class="field full"><label>جملة تحت الاسم في الرئيسية</label><input name="tagline" value="${esc(o.tagline || '')}" placeholder="شقق وفيلات وأراضي — بيع وإيجار"></div>
          <div class="field"><label>الموبايل</label><input name="phone" value="${esc(o.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field"><label>واتساب</label><input name="whatsapp" value="${esc(o.whatsapp || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field full"><label>العنوان</label><input name="address" value="${esc(o.address || '')}" placeholder="المعادي، القاهرة"></div>
          <div class="field full"><label>البريد الإلكتروني</label><input name="email" type="email" value="${esc(o.email || '')}"></div>
          <div class="field full"><label>نبذة عن المكتب</label><textarea name="about" style="min-height:110px">${esc(o.about || '')}</textarea></div>
          <div class="field full">
            <label>اللوجو</label>
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              <div id="logoPrev" style="width:64px;height:64px;border-radius:14px;overflow:hidden;background:var(--ink);display:grid;place-items:center;color:var(--sand);flex:none">
                ${o.logo_url ? `<img src="${esc(o.logo_url)}" style="width:100%;height:100%;object-fit:cover">` : '—'}
              </div>
              <label class="upload" style="padding:12px 16px;flex:1"><input type="file" accept="image/*" id="logoInput"> اختر صورة اللوجو</label>
            </div>
          </div>
        </div>
        <div class="save-bar"><button class="btn btn-sand" type="submit">حفظ البيانات</button><span class="saving" id="officeMsg"></span></div>
      </form>
    </div>`;
  let logoUrl = o.logo_url || '';
  $('#logoInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const msg = $('#officeMsg'); msg.textContent = 'بيرفع اللوجو…';
    try {
      logoUrl = await uploadImage(f);
      $('#logoPrev').innerHTML = `<img src="${esc(logoUrl)}" style="width:100%;height:100%;object-fit:cover">`;
      msg.textContent = 'اضغط حفظ';
    } catch (err) { msg.textContent = ''; toast('فشل رفع اللوجو'); }
  });
  $('#officeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target, msg = $('#officeMsg');
    const payload = { logo_url: logoUrl, updated_at: new Date().toISOString() };
    ['name', 'tagline', 'phone', 'whatsapp', 'address', 'email', 'about'].forEach(k => payload[k] = f.elements[k].value.trim());
    const { error } = await sb.from('offices').update(payload).eq('id', 1);
    if (error) { toast(arError(error.message)); return; }
    office = await getOffice(true); applyOffice(office);
    msg.textContent = 'تم الحفظ ✓';
  });
}

/* ---------------- people ---------------- */
async function loadPeople() {
  const { data } = await sb.from('profiles').select('*').order('created_at');
  people = data || [];
}

function renderPeople() {
  const el = document.getElementById('tab-users');
  if (!can('users')) { el.innerHTML = `<div class="empty"><b>مش متاح</b>إدارة المستخدمين للمدير العام بس.</div>`; return; }
  const link = location.origin + '/aqar/dashboard/';
  el.innerHTML = `
    <div class="view-hd"><div><h1>المستخدمون</h1><p>حدد كل واحد بيشوف ويعمل إيه</p></div><button class="btn btn-ghost btn-sm" id="refreshPeople">تحديث</button></div>
    <div class="panel" style="margin-bottom:16px">
      <h3 style="font-size:15px;margin-bottom:6px">إضافة شخص جديد</h3>
      <p class="note" style="margin-bottom:10px">ابعتله اللينك ده، يعمل حساب بنفسه، وبعدها فعّله من تحت وحدد صلاحيته.</p>
      <div class="copybox"><code>${esc(link)}</code><button class="mini" id="copyLink">نسخ</button></div>
    </div>
    <table class="table">
      <thead><tr><th>الاسم</th><th>البريد</th><th>الموبايل</th><th>الصلاحية</th><th>الحالة</th></tr></thead>
      <tbody>
        ${people.map(p => `<tr data-id="${p.id}">
          <td><b>${esc(p.full_name || '—')}</b>${p.id === me.id ? ' <span class="note">(أنت)</span>' : ''}</td>
          <td dir="ltr" style="text-align:right">${esc(p.email || '')}</td>
          <td dir="ltr" style="text-align:right">${esc(p.phone || '—')}</td>
          <td><select class="mini" data-role="${p.id}" ${p.id === me.id ? 'disabled' : ''}>
            ${['pending', 'sales', 'manager', 'admin'].map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${ROLE_LABEL[r]}</option>`).join('')}
          </select></td>
          <td><label class="switch"><input type="checkbox" data-active="${p.id}" ${p.active ? 'checked' : ''} ${p.id === me.id ? 'disabled' : ''}> مفعّل</label></td>
        </tr>`).join('')}
      </tbody>
    </table>`;

  $('#refreshPeople').addEventListener('click', async () => { await loadPeople(); renderPeople(); });
  $('#copyLink').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link); $('#copyLink').textContent = 'تم'; }
    catch { toast('انسخ اللينك يدوي'); }
  });
  el.addEventListener('change', async (e) => {
    const roleSel = e.target.closest('[data-role]');
    const act = e.target.closest('[data-active]');
    if (roleSel) {
      const { error } = await sb.from('profiles').update({ role: roleSel.value }).eq('id', roleSel.dataset.role);
      if (error) toast(arError(error.message)); else toastOk('تم تغيير الصلاحية');
    }
    if (act) {
      const { error } = await sb.from('profiles').update({ active: act.checked }).eq('id', act.dataset.active);
      if (error) toast(arError(error.message)); else toastOk('تم');
    }
  });
}

/* ---------------- enquiries ---------------- */
async function loadEnquiries() {
  const { data } = await sb.from('enquiries').select('*').order('created_at', { ascending: false }).limit(200);
  enquiries = data || [];
  const n = document.getElementById('nEnq');
  if (n) { const fresh = enquiries.filter(x => x.status === 'new').length; n.textContent = fresh; n.hidden = !fresh; }
}

function renderEnquiries() {
  const el = document.getElementById('tab-enquiries');
  if (!can('enquiries')) { el.innerHTML = `<div class="empty"><b>مش متاح</b></div>`; return; }
  el.innerHTML = `
    <div class="view-hd"><div><h1>الطلبات</h1><p>عروض العملاء وطلبات المعاينة</p></div><button class="btn btn-ghost btn-sm" id="refreshEnq">تحديث</button></div>
    ${enquiries.length ? `<table class="table">
      <thead><tr><th>النوع</th><th>الاسم</th><th>الموبايل</th><th>التفاصيل</th><th>الحالة</th></tr></thead>
      <tbody>${enquiries.map(q => `<tr>
        <td>${q.kind === 'offer' ? 'عرض عقار' : 'استفسار'}</td>
        <td><b>${esc(q.name)}</b></td>
        <td dir="ltr" style="text-align:right"><a href="tel:${esc(q.phone)}">${esc(q.phone)}</a></td>
        <td class="note" style="max-width:320px">${esc([q.property_type && TYPES[q.property_type], q.purpose && PURPOSES[q.purpose], q.area, q.expected_price ? money(q.expected_price) : '', q.message].filter(Boolean).join(' · '))}</td>
        <td><select class="mini" data-enq="${q.id}">
          <option value="new" ${q.status === 'new' ? 'selected' : ''}>جديد</option>
          <option value="contacted" ${q.status === 'contacted' ? 'selected' : ''}>تم التواصل</option>
          <option value="closed" ${q.status === 'closed' ? 'selected' : ''}>مقفول</option>
        </select></td>
      </tr>`).join('')}</tbody></table>`
    : `<div class="empty"><b>مفيش طلبات لسه</b>أول ما حد يبعت عرض أو يطلب معاينة هيظهر هنا.</div>`}`;

  $('#refreshEnq').addEventListener('click', async () => { await loadEnquiries(); renderEnquiries(); });
  el.addEventListener('change', async (e) => {
    const s = e.target.closest('[data-enq]'); if (!s) return;
    const { error } = await sb.from('enquiries').update({ status: s.value }).eq('id', s.dataset.enq);
    if (error) toast(arError(error.message));
  });
}

/* ---------------- account ---------------- */
function renderAccount() {
  const el = document.getElementById('tab-account');
  el.innerHTML = `
    <div class="view-hd"><div><h1>حسابي</h1><p>${esc(profile.email || '')} · ${ROLE_LABEL[profile.role] || ''}</p></div></div>
    <div class="editor">
      <form id="accForm">
        <div class="form-grid">
          <div class="field"><label>الاسم</label><input name="full_name" value="${esc(profile.full_name || '')}"></div>
          <div class="field"><label>الموبايل (بيظهر على عقاراتك)</label><input name="phone" value="${esc(profile.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
        </div>
        <div class="save-bar"><button class="btn btn-sand" type="submit">حفظ</button><span class="saving" id="accMsg"></span></div>
      </form>
    </div>
    <div class="editor">
      <h2 style="font-size:16px">تغيير كلمة السر</h2>
      <form id="pwForm">
        <div class="form-grid">
          <div class="field"><label>كلمة السر الجديدة</label><input name="password" type="password" minlength="8" required autocomplete="new-password"></div>
        </div>
        <div class="save-bar"><button class="btn btn-ghost" type="submit">تغيير</button><span class="saving" id="pwMsg"></span></div>
      </form>
    </div>`;

  $('#accForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const { error } = await sb.from('profiles').update({
      full_name: f.elements.full_name.value.trim(), phone: f.elements.phone.value.trim()
    }).eq('id', me.id);
    $('#accMsg').textContent = error ? '' : 'تم الحفظ ✓';
    if (error) toast(arError(error.message));
    else { profile.full_name = f.elements.full_name.value.trim(); $('#whoName').textContent = profile.full_name; }
  });
  $('#pwForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: e.target.elements.password.value });
    $('#pwMsg').textContent = error ? '' : 'تم ✓';
    if (error) toast(arError(error.message));
    else e.target.reset();
  });
}

function toastOk(msg) {
  const d = document.createElement('div');
  d.className = 'alert alert-ok';
  d.style.cssText = 'position:fixed;inset-inline:16px;bottom:16px;z-index:99;max-width:420px;margin:auto;box-shadow:var(--sh)';
  d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

boot();

/* ---------------- activity ---------------- */
const ACTION_LABEL = {
  create: 'أضاف عقار جديد', status: 'غيّر حالة عقار', price: 'عدّل سعر عقار',
  images: 'أضاف صور لعقار', edit: 'عدّل بيانات عقار', delete: 'حذف عقار'
};
const ST_LABEL = { draft: 'مسودة', available: 'متاح', sold: 'تم البيع', rented: 'تم التأجير', unavailable: 'غير متاح' };

async function loadActivity() {
  const { data, error } = await sb.from('activity_log').select('*').order('at', { ascending: false }).limit(120);
  if (error) { toast(arError(error.message)); return []; }
  return data || [];
}

async function renderActivity() {
  const el = document.getElementById('tab-activity');
  el.innerHTML = `<div class="view-hd"><div><h1>سجل النشاطات</h1><p>كل حركة على العقارات، مين عملها وامتى</p></div>
    <button class="btn btn-line btn-sm" id="refreshAct">تحديث</button></div>
    <div class="card-box" id="actList"><p class="note">بيحمّل…</p></div>`;
  const rows = await loadActivity();
  const box = document.getElementById('actList');
  if (!rows.length) { box.innerHTML = `<div class="empty"><b>مفيش نشاط لسه</b>أول ما حد يضيف أو يعدّل عقار هيتسجل هنا.</div>`; }
  else box.innerHTML = rows.map(r => {
    const d = r.details || {};
    let extra = '';
    if (r.action === 'status') extra = ` من «${ST_LABEL[d.from] || d.from || '—'}» إلى «${ST_LABEL[d.to] || d.to || '—'}»`;
    if (r.action === 'price') extra = ` من ${money(d.from)} إلى ${money(d.to)}`;
    if (r.action === 'images') extra = ` (${d.count || 0} صور)`;
    return `<div class="log-item"><span class="log-dot"></span><div>
      <div><b>${esc(r.actor_name || 'مستخدم')}</b> ${ACTION_LABEL[r.action] || r.action}${r.entity_label ? ` — ${esc(r.entity_label)}` : ''}${extra}</div>
      <div class="t">${new Date(r.at).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${r.actor_role ? ' · ' + (ROLE_LABEL[r.actor_role] || r.actor_role) : ''}</div>
    </div></div>`;
  }).join('');
  document.getElementById('refreshAct')?.addEventListener('click', renderActivity);
}

/* ---------------- site settings (full) ---------------- */
function renderOfficeFull() {
  const el = document.getElementById('tab-office');
  if (!can('manageOffice')) { el.innerHTML = `<div class="empty"><b>مش متاح</b>الصفحة دي للإدارة بس.</div>`; return; }
  const o = office;
  el.innerHTML = `
    <div class="view-hd"><div><h1>إعدادات الموقع</h1><p>الاسم واللوجو والألوان وبيانات التواصل — كلها من هنا</p></div></div>
    <div class="editor">
      <form id="officeForm">
        <h2 style="font-size:15px">الهوية</h2>
        <div class="form-grid">
          <div class="field full"><label>اسم الشركة (عربي)</label><input name="name" value="${esc(o.name || '')}" required></div>
          <div class="field"><label>الاسم الإنجليزي (فوق العربي وفي الواجهة)</label><input name="logo_en" value="${esc(o.logo_en || '')}" placeholder="REAL ESTATE"></div>
          <div class="field"><label>جملة تحت الاسم</label><input name="tagline" value="${esc(o.tagline || '')}"></div>
          <div class="field"><label>الكلمات الصغيرة تحت الاسم</label><input name="hero_words" value="${esc(o.hero_words || '')}" placeholder="ابحث · اعرض · امتلك"></div>
          <div class="field"><label>سطر العنوان الأول (خفيف)</label><input name="hero_l1" value="${esc(o.hero_l1 || '')}" placeholder="العقار الصح"></div>
          <div class="field"><label>سطر العنوان الثاني (ثقيل)</label><input name="hero_l2" value="${esc(o.hero_l2 || '')}" placeholder="يبدأ من التفاصيل."></div>
          <div class="field full"><label>نبذة عن الشركة</label><textarea name="about" style="min-height:100px">${esc(o.about || '')}</textarea></div>
          <div class="field full">
            <label>اللوجو (صورة)</label>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
              <div id="logoPrev" style="width:60px;height:60px;border-radius:12px;overflow:hidden;background:var(--stone);border:1px solid var(--line);display:grid;place-items:center;color:var(--gold-deep);flex:none">
                ${o.logo_url ? `<img src="${esc(o.logo_url)}" style="width:100%;height:100%;object-fit:cover">` : '—'}
              </div>
              <label class="upload" style="padding:11px 15px;flex:1"><input type="file" accept="image/*" id="logoInput"> اختر صورة اللوجو</label>
            </div>
          </div>
          <div class="field full">
            <label>صورة الواجهة (الهيرو)</label>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
              <div id="heroPrev" style="width:96px;height:60px;border-radius:10px;overflow:hidden;background:var(--warm);flex:none">
                ${o.hero_url ? `<img src="${esc(o.hero_url)}" style="width:100%;height:100%;object-fit:cover">` : ''}
              </div>
              <label class="upload" style="padding:11px 15px;flex:1"><input type="file" accept="image/*" id="heroInput"> اختر صورة الواجهة</label>
            </div>
          </div>
        </div>

        <h2 style="font-size:15px;margin-top:22px">الألوان</h2>
        <div class="form-grid">
          <div class="field"><label>لون النص الأساسي</label><input name="color_ink" type="color" value="${esc(o.color_ink || '#14110D')}" style="height:42px;padding:4px"></div>
          <div class="field"><label>اللمسة الذهبية</label><input name="color_sand" type="color" value="${esc(o.color_sand || '#C6AC83')}" style="height:42px;padding:4px"></div>
          <div class="field"><label>خلفية الصفحات</label><input name="color_paper" type="color" value="${esc(o.color_paper || '#F5F3EE')}" style="height:42px;padding:4px"></div>
        </div>

        <h2 style="font-size:15px;margin-top:22px">التواصل</h2>
        <div class="form-grid">
          <div class="field"><label>الموبايل</label><input name="phone" value="${esc(o.phone || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field"><label>واتساب</label><input name="whatsapp" value="${esc(o.whatsapp || '')}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field full"><label>العنوان</label><input name="address" value="${esc(o.address || '')}"></div>
          <div class="field"><label>البريد</label><input name="email" type="email" value="${esc(o.email || '')}"></div>
          <div class="field"><label>مواعيد العمل</label><input name="hours" value="${esc(o.hours || '')}" placeholder="السبت - الخميس، 10ص - 6م"></div>
          <div class="field full"><label>رابط الخريطة</label><input name="map_url" value="${esc(o.map_url || '')}" dir="ltr" placeholder="https://maps.google.com/..."></div>
        </div>

        <h2 style="font-size:15px;margin-top:22px">السوشيال ميديا</h2>
        <div class="form-grid">
          <div class="field"><label>فيسبوك</label><input name="facebook_url" value="${esc(o.facebook_url || '')}" dir="ltr"></div>
          <div class="field"><label>انستجرام</label><input name="instagram_url" value="${esc(o.instagram_url || '')}" dir="ltr"></div>
          <div class="field"><label>تيك توك</label><input name="tiktok_url" value="${esc(o.tiktok_url || '')}" dir="ltr"></div>
          <div class="field"><label>يوتيوب</label><input name="youtube_url" value="${esc(o.youtube_url || '')}" dir="ltr"></div>
        </div>
        <div class="save-bar"><button class="btn btn-gold" type="submit">حفظ الإعدادات</button><span class="saving" id="officeMsg"></span></div>
      </form>
    </div>`;

  let logoUrl = o.logo_url || '', heroUrl = o.hero_url || '';
  document.getElementById('logoInput').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    document.getElementById('officeMsg').textContent = 'بيرفع اللوجو…';
    try { logoUrl = await uploadImage(f); document.getElementById('logoPrev').innerHTML = `<img src="${esc(logoUrl)}" style="width:100%;height:100%;object-fit:cover">`; document.getElementById('officeMsg').textContent = 'اضغط حفظ'; }
    catch { toast('فشل رفع اللوجو'); }
  });
  document.getElementById('heroInput').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    document.getElementById('officeMsg').textContent = 'بيرفع صورة الواجهة…';
    try { heroUrl = await uploadImage(f); document.getElementById('heroPrev').innerHTML = `<img src="${esc(heroUrl)}" style="width:100%;height:100%;object-fit:cover">`; document.getElementById('officeMsg').textContent = 'اضغط حفظ'; }
    catch { toast('فشل رفع الصورة'); }
  });

  document.getElementById('officeForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, msg = document.getElementById('officeMsg');
    const payload = { logo_url: logoUrl, hero_url: heroUrl, updated_at: new Date().toISOString() };
    ['name','logo_en','tagline','hero_words','hero_l1','hero_l2','about','color_ink','color_sand','color_paper','phone','whatsapp','address','email','hours','map_url','facebook_url','instagram_url','tiktok_url','youtube_url']
      .forEach(k => { if (f.elements[k]) payload[k] = f.elements[k].value.trim(); });
    const { error } = await sb.from('offices').update(payload).eq('id', 1);
    if (error) { toast(arError(error.message)); return; }
    office = await getOffice(true); applyOffice(office);
    msg.textContent = 'تم الحفظ ✓';
  });
}
