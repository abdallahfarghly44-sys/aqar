import { CONTENT_FIELDS, fetchContent } from '../assets/content.js?v=1';
import { esc } from '../assets/core.js?v=13';

const pages = {
  quick:'تعديلات سريعة', home:'الرئيسية', shared:'مشترك بين الصفحات', listings:'العقارات', property:'تفاصيل العقار',
  offer:'اعرض عقارك', about:'من نحن', team:'فريق العمل', contact:'تواصل معنا'
};
const sections = {
  hero:'واجهة الرئيسية', icons:'أيقونات الواجهة', search:'شريط البحث', images:'الصور واللوجو',
  property_types:'أنواع العقارات', why_us:'ليه إحنا', team_feature:'فريق العمل في الرئيسية',
  call_to_action:'عرض عقار', header:'رأس الصفحة', navigation:'القائمة', footer:'الفوتر',
  taxonomy:'أنواع العقارات وحالاتها', cards:'البطاقات ووسائل التواصل', body:'محتوى الصفحة',
  filters:'خيارات البحث', feedback:'رسائل الموقع', related:'العقارات المشابهة', form:'النموذج',
  metadata:'عنوان الصفحة ووصفها ومشاركة الرابط'
};
const keyFor = el => el.getAttribute('data-key');
const allowedImage = f => ['image/jpeg','image/png','image/webp'].includes(f.type) && f.size <= 8 * 1024 * 1024;
const draft = new Map();
let chosen = 'quick';
const wishPreview = (url) => /^https:\/\//.test(url) ? url : '../' + url;
const publicLinks = {quick:'index.html',home:'index.html',shared:'index.html'};

function renderField(key, f, row) {
  const label = `<strong>${esc(f.label)}</strong>`;
  const id = 'copy-' + key;
  if (f.kind === 'image') {
    const src = wishPreview(row?.value || f.default);
    return `<div class="copy-field copy-media" data-image="${esc(key)}">${label}
      <img src="${esc(src)}" alt="" data-preview>
      <div><input type="file" aria-label="${esc(f.label)}" accept="image/jpeg,image/png,image/webp" data-file="${esc(key)}" tabindex="0">
      <button type="button" class="link-btn" data-clear="${esc(key)}">ارجع للصورة الأصلية</button></div>
      <small class="note" data-file-note>JPG أو PNG أو WebP، بحد أقصى 8 ميجابايت</small></div>`;
  }
  const value = row?.value ?? '';
  const effective = row?.default_value ?? f.default;
  const long = f.kind === 'long';
  return `<div class="field copy-field${long?' full':''}"><label for="${esc(id)}">${label}<small>${esc(effective)}</small></label>
    ${long ? `<textarea id="${esc(id)}" data-key="${esc(key)}" maxlength="8000" rows="3">${esc(value)}</textarea>`:
    `<input id="${esc(id)}" data-key="${esc(key)}" value="${esc(value)}" maxlength="8000">`}</div>`;
}

async function optimize(file, logo) {
  const bitmap = await createImageBitmap(file);
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 65000000) throw Error('invalid_image');
    const max = logo ? 720 : 2560;
    const scale = Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bitmap.width*scale)); c.height = Math.max(1, Math.round(bitmap.height*scale));
    const ctx = c.getContext('2d');
    if (!logo) { ctx.fillStyle='#E8E1D9'; ctx.fillRect(0,0,c.width,c.height); }
    ctx.drawImage(bitmap,0,0,c.width,c.height);
    return await new Promise((ok,no)=>c.toBlob(v=>v?ok(v):no(Error('invalid_image')),logo?'image/png':'image/jpeg',.86));
  } finally { bitmap.close(); }
}

const quickFields = {
  hero_l2:{label:'العنوان الكبير',fallback:'اختار بثقة.'},
  hero_l1:{label:'السطر الخفيف فوق العنوان',fallback:'اشتري، بيع، أو أجّر'},
  tagline:{label:'الوصف تحت العنوان',fallback:'شقق وفيلات وأراضي للبيع والشراء والإيجار، بتفاصيل واضحة ورقم المسؤول عن كل عقار.',long:true},
  address:{label:'العنوان',fallback:''}, phone:{label:'رقم تليفون المكتب',fallback:'',tel:true},
  footer:{label:'سطر التعريف في الفوتر',fallback:CONTENT_FIELDS['shared.footer.item_01'].default,long:true},
  about:{label:'نبذة عن المنصة',fallback:'منصة عقارية متخصصة في بيع وشراء وإيجار الشقق والفيلات والمحلات والأراضي، بمتابعة كاملة من المعاينة لحد التعاقد.',long:true}
};
const footerKey='shared.footer.item_01';
const quickDraft = new Map();

async function renderQuick(host, sb, rows) {
  host.innerHTML='<p class="editor">تحميل التعديلات السريعة…</p>';
  const {data:office,error}=await sb.from('offices').select('hero_l2,hero_l1,tagline,address,phone,about').eq('id',1).single();
  if (error) { host.innerHTML='<div class="alert alert-err">إعدادات المكتب ما اتحملتش.</div>'; return; }
  const original={...office,footer:rows.get(footerKey).value};
  host.innerHTML=`<form id="quickForm" class="editor"><h2>تعديلات سريعة</h2><p class="note">أهم النصوص وبيانات المكتب في مكان واحد. باقي الخانات تقدر تفتحها من قائمة الصفحة فوق.</p>
    <div class="form-grid">${Object.entries(quickFields).map(([k,f])=>`<div class="field${f.long?' full':''}"><label for="quick-${k}">${f.label}</label>${f.long?`<textarea id="quick-${k}" data-quick="${k}" rows="2" maxlength="8000" placeholder="${esc(f.fallback)}">${esc(original[k]??'')}</textarea>`:`<input id="quick-${k}" data-quick="${k}" ${f.tel?'inputmode="tel"':''} maxlength="8000" placeholder="${esc(f.fallback)}" value="${esc(original[k]??'')}">`}</div>`).join('')}</div>
    <div class="save-bar"><button type="submit" class="btn btn-gold">حفظ التعديلات السريعة</button><span id="quickMsg" class="saving" aria-live="polite"></span></div></form>`;
  const form=host.querySelector('form'), msg=host.querySelector('#quickMsg'), button=form.querySelector('button');
  for (const input of form.querySelectorAll('[data-quick]')) {
    const key=input.dataset.quick;
    if (quickDraft.has(key)) input.value=quickDraft.get(key).value;
    input.oninput=()=>{
      const expected=quickDraft.has(key)?quickDraft.get(key).expected:original[key];
      if (input.value.trim()===(expected??'')) quickDraft.delete(key);
      else quickDraft.set(key,{expected,value:input.value.trim()});
      msg.textContent='فيه تعديلات لسه ما اتحفظتش';
    };
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    if (!quickDraft.size) { msg.textContent='مفيش تغيير للحفظ'; return; }
    const pending=new Map(quickDraft);
    const office_edits=Object.fromEntries([...pending].filter(([k])=>k!=='footer'));
    const footer=pending.get('footer');
    const edits=footer?[{key:footerKey,expected:footer.expected,value:footer.value||null}]:[];
    const inputs=[...form.querySelectorAll('[data-quick]')];
    button.disabled=true; inputs.forEach(e=>e.disabled=true); msg.textContent='جاري الحفظ…';
    try {
      const {data,error}=await sb.rpc('save_site_quick',{edits,office_edits});
      if (error || data!==pending.size) {msg.textContent=error?.message?.includes('content_conflict')?'حد عدّل نفس الخانة. افتح التبويب تاني قبل الحفظ.':'الحفظ ما تمش. جرّب تاني.'; return; }
      for (const [k,x] of pending) { original[k]=k==='footer'?(x.value||null):x.value; quickDraft.delete(k); }
      if (footer) { rows.get(footerKey).value=original.footer; draft.delete(footerKey); }
      msg.textContent='تم الحفظ ✓';
    } catch { msg.textContent='ما اتأكدناش من الحفظ. افتح التبويب تاني وراجع القيم.'; }
    finally { button.disabled=false; inputs.forEach(e=>e.disabled=false); }
  };
}

export async function renderContentEditor(el, sb, user, onOffice) {
  el.innerHTML = `<div class="view-hd"><div><h1>محتوى الموقع</h1><p>تحميل النصوص والصور…</p></div></div>`;
  let rows;
  try { rows = new Map((await fetchContent(sb)).map(r=>[r.key,r])); }
  catch { el.innerHTML += `<div class="alert alert-err">المحتوى ما اتحملش. افتح التبويب تاني وجرب.</div>`; return; }
  if (!rows.size) { el.innerHTML += `<div class="alert alert-err">خانات المحتوى مش متاحة دلوقتي.</div>`; return; }
  let generation = 0;
  function draw(page) {
    chosen = page;
    const version = ++generation;
    const groups = {};
    const photos = new Map();
    const keys = Object.keys(CONTENT_FIELDS).filter(k=>k.startsWith(page+'.') && rows.has(k));
    for (const k of keys) (groups[k.split('.')[1]] ||= []).push(k);
    const link = publicLinks[page] || page+'.html';
    el.innerHTML = `<div class="view-hd"><div><h1>محتوى الموقع</h1><p>اختار الصفحة، وعدّل النص أو الصورة واضغط حفظ. التعديلات بتظهر على الموقع.</p></div><a class="btn btn-ghost" href="../${esc(link)}" target="_blank" rel="noopener">افتح الصفحة</a></div>
      <div class="editor copy-nav"><label for="contentPage"><b>الصفحة</b></label><select id="contentPage">${Object.entries(pages).map(([k,n])=>`<option value="${k}" ${k===page?'selected':''}>${n}</option>`).join('')}</select>
      <button class="link-btn" id="copyOffice" type="button">الهوية والعنوان والتواصل</button>
      <p class="note full">النص اللي تحت اسم الخانة هو النص الأصلي. امسح التعديل لو عايز ترجع له. سيب الكلمات بين الأقواس زي {office} و{count} لو عايز بياناتها تظهر.</p></div>
      ${page==='quick'?'<div id="quickContent"></div>':''}
      <form id="copyForm" class="copy-form" ${page==='quick'?'hidden':''}>
        ${Object.entries(groups).map(([s,ks])=>`<details class="editor copy-section" data-section="${s}" ${['hero','body','header'].includes(s) || Object.keys(groups).length===1?'open':''}><summary>${esc(sections[s] || s)} <small>${ks.length}</small></summary><div class="form-grid">${ks.map(k=>renderField(k,CONTENT_FIELDS[k],rows.get(k))).join('')}</div></details>`).join('')}
        <div class="editor save-bar copy-save"><button class="btn btn-gold" type="submit">حفظ المحتوى</button><span class="saving" aria-live="polite" id="copyMsg"></span></div>
      </form>`;
    const form = el.querySelector('#copyForm'), message = el.querySelector('#copyMsg'), selector = el.querySelector('#contentPage');
    if (page==='quick') renderQuick(el.querySelector('#quickContent'),sb,rows);
    for (const input of form.querySelectorAll('[data-key]')) {
      const key = keyFor(input);
      if (draft.has(key)) input.value = draft.get(key).value;
      input.addEventListener('input', () => {
        const expected = draft.has(key) ? draft.get(key).expected : rows.get(key).value;
        if ((input.value.trim() || null) === expected) draft.delete(key);
        else draft.set(key,{expected,value:input.value});
        message.textContent = 'فيه تعديلات لسه ما اتحفظتش';
      });
    }
    el.querySelector('#copyOffice').addEventListener('click', onOffice);
    selector.addEventListener('change', ()=>{
      if (photos.size && !window.confirm('الصور اللي اخترتها لسه ما اتحفظتش. تكمل وتسيب الصور؟')) { selector.value = page; return; }
      for (const pic of photos.values()) if (pic.url) URL.revokeObjectURL(pic.url);
      draw(selector.value);
    });
    for (const field of form.querySelectorAll('[data-image]')) {
      const k = field.dataset.image, preview = field.querySelector('[data-preview]'), input = field.querySelector('[data-file]'), note = field.querySelector('[data-file-note]');
      input.onchange = () => {
        const file = input.files[0]; if (!file) return;
        if (!allowedImage(file)) { note.textContent='اختار صورة مدعومة حجمها 8 ميجابايت أو أقل.'; input.value=''; return; }
        if (photos.get(k)?.url) URL.revokeObjectURL(photos.get(k).url);
        const url=URL.createObjectURL(file); photos.set(k,{file,url}); preview.src=url;
        note.textContent='الصورة جاهزة. اضغط حفظ المحتوى.';
      };
      field.querySelector('[data-clear]').onclick = () => {
        if (photos.get(k)?.url) URL.revokeObjectURL(photos.get(k).url);
        photos.set(k,{reset:true}); preview.src=wishPreview(CONTENT_FIELDS[k].default); input.value='';
        note.textContent='الصورة الأصلية هترجع بعد الحفظ.';
      };
    }
    form.addEventListener('submit', async e=>{
      e.preventDefault();
      const button=form.querySelector('button[type=submit]'); button.disabled=true; selector.disabled=true;
      message.textContent='جاري الحفظ…';
      const changes = keys.filter(k=>draft.has(k)).map(k=>({key:k,expected:draft.get(k).expected,value:draft.get(k).value.trim()||null}));
      const store=sb.storage.from('website-media'), uploaded=[];
      let committed=false;
      try {
        for (const [k,img] of photos) {
          let value=null;
          if (img.file) {
            const logo=k.endsWith('.logo'), blob=await optimize(img.file,logo);
            const path=`${user.id}/${crypto.randomUUID()}.${logo?'png':'jpg'}`;
            const {error}=await store.upload(path,blob,{contentType:blob.type,cacheControl:'31536000',upsert:false});
            if (error) throw error;
            uploaded.push(path); value=store.getPublicUrl(path).data.publicUrl;
          }
          changes.push({key:k,expected:rows.get(k).value,value});
        }
        const changed=changes.filter(r=>r.value!==r.expected);
        if (changed.length) {
          const {data,error}=await sb.rpc('save_site_content',{edits:changed});
          if (error || data!==changed.length) throw error || Error('content_conflict');
        }
        committed=true;
        for (const v of changes) { rows.get(v.key).value=v.value; draft.delete(v.key); }
        for (const [key,pic] of photos) {
          if (pic.url) URL.revokeObjectURL(pic.url);
          const field = form.querySelector(`[data-image="${key}"]`);
          field.querySelector('[data-preview]').src = wishPreview(rows.get(key).value || CONTENT_FIELDS[key].default);
          field.querySelector('[data-file]').value = '';
        }
        photos.clear();
        if (version===generation) {
          for (const f of form.querySelectorAll('[data-file-note]')) f.textContent='تم الحفظ.';
          message.textContent=changed.length?'تم الحفظ ✓':'مفيش تغيير للحفظ';
        }
      } catch(error) {
        if (!committed && uploaded.length) {
          // On an ambiguous network result do not delete a possibly committed image.
          if (error.code || error.message==='content_conflict') await store.remove(uploaded).catch(()=>{});
        }
        message.textContent=error?.message?.includes('content_conflict')?'حد عدّل نفس الخانة. افتح التبويب تاني قبل الحفظ.':'ما اتأكدناش من الحفظ. راجع الخانات وحاول تاني.';
      } finally {button.disabled=false; selector.disabled=false;}
    });
  }
  draw(chosen);
}
