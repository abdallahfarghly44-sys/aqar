import { CONTENT_FIELDS } from './content-fields.js?v=1';

export { CONTENT_FIELDS };
let content = {};

export function applyTokens(text, values = {}) {
  return text.replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(values, key) ? String(values[key] ?? '') : token);
}

export function copy(key, values) {
  return applyTokens(content[key]?.trim() ? content[key] : CONTENT_FIELDS[key]?.default || '', values);
}

export async function fetchContent(sb, page) {
  let q = sb.from('site_content').select('key,value,default_value');
  if (page) q = q.in('page', ['shared', page]);
  const { data, error } = await (typeof AbortSignal?.timeout==='function' ? q.abortSignal(AbortSignal.timeout(5000)) : q);
  if (error) throw error;
  return data || [];
}

export async function loadContent(sb, doc = document) {
  const page = doc.documentElement.dataset.contentPage;
  if (!page) return;
  try {
    content = Object.fromEntries((await fetchContent(sb, page)).map(row => [row.key, row.value?.trim() ? row.value : row.default_value]));
  } catch (error) {
    console.warn('Could not load site copy; using built-in defaults.', error.code);
  }
}

export function applyCopy(office, doc = document) {
  const opts = { office: office.name || 'المنصة ريل استيت' };
  const walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_COMMENT);
  for (let n; (n = walk.nextNode());) {
    const key = n.data.startsWith('copy:') && n.data.slice(5);
    if (!key || n.nextSibling?.nodeType !== Node.TEXT_NODE || !CONTENT_FIELDS[key]) continue;
    const node = n.nextSibling;
    const text = copy(key, opts);
    if (node.data.trim() !== text) node.data = node.data.replace(/\S[\s\S]*\S|\S/, () => text);
  }
  for (const attr of ['text', 'placeholder', 'aria-label', 'title', 'alt', 'content']) {
    for (const el of doc.querySelectorAll(`[data-copy-${attr}]`)) {
      const key = el.getAttribute(`data-copy-${attr}`);
      if (!CONTENT_FIELDS[key]) continue;
      const value = copy(key, opts);
      if (attr === 'text') el.textContent = value;
      else el.setAttribute(attr, value);
    }
  }
}

export function siteImage(key, root) {
  const fallback = CONTENT_FIELDS[key].default;
  const value = copy(key);
  if (value === fallback) return value;
  try {
    const url = new URL(value);
    return url.origin === new URL(root).origin && url.pathname.startsWith('/storage/v1/object/public/website-media/') ? url.href : fallback;
  } catch { return fallback; }
}

export function applyImages(root) {
  const image = document.querySelector('.hero-bg img');
  const source = document.querySelector('.hero-bg source');
  if (image && source) {
    const wide = siteImage('home.images.wide', root);
    const portrait = siteImage('home.images.portrait', root);
    image.addEventListener('error', () => {
      source.srcset = CONTENT_FIELDS['home.images.portrait'].default;
      image.src = CONTENT_FIELDS['home.images.wide'].default;
    }, { once: true });
    if (source.getAttribute('srcset') !== portrait) source.srcset = portrait;
    if (image.getAttribute('src') !== wide) image.src = wide;
  }
  const mark = document.querySelector('.hero-mark');
  if (mark) {
    mark.addEventListener('error', () => { mark.src = CONTENT_FIELDS['shared.images.logo'].default; }, { once: true });
    const url = siteImage('shared.images.logo', root);
    if (mark.getAttribute('src') !== url) mark.src = url;
  }
}
