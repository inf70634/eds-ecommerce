import { INDEX_PAGE_LIMIT, LISTING_FALLBACK_COLUMNS, LISTING_ROWS } from './constants.js';

const priceFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const sheetCache = new Map();
const indexCache = new Map();

export function createElement(tag, className = '', text = '', attrs = {}) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value));
  return el;
}

export function slugify(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatPrice(value) {
  return priceFormat.format(value);
}

export function toNumber(value) {
  const number = parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isNaN(number) ? 0 : number;
}

export function toBoolean(value) {
  return ['true', 'yes', 'y', '1'].includes(String(value).trim().toLowerCase());
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function getPageSize(list) {
  const columns = parseInt(getComputedStyle(list).getPropertyValue('--columns'), 10);
  return (columns || LISTING_FALLBACK_COLUMNS) * LISTING_ROWS;
}

export function readStorage(key, fallback = []) {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch (e) {
    return fallback;
  }
}

export function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    return false;
  }
}

export function readSavedData(key, fallback) {
  const raw = localStorage.getItem(key);
  return raw === null ? fallback : JSON.parse(raw);
}

export function saveData(key, value) {
  if (!writeStorage(key, value)) {
    throw new Error('Could not save your data. Allow browser storage and try again.');
  }
}

export function emit(name, detail = {}) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

export function announce(message) {
  const host = document.querySelector('dialog[open]') || document.body;
  let region = host.querySelector(':scope > .live-region');
  if (!region) {
    region = createElement('div', 'live-region sr-only', '', { role: 'status' });
    host.append(region);
  }
  region.textContent = '';
  setTimeout(() => { region.textContent = message; }, 100);
}

export function fetchIndex(url) {
  if (!indexCache.has(url)) {
    const request = (async () => {
      const rows = [];
      let offset = 0;
      let total = 1;
      while (offset < total) {
        // eslint-disable-next-line no-await-in-loop
        const resp = await fetch(`${url}?offset=${offset}&limit=${INDEX_PAGE_LIMIT}`);
        if (!resp.ok) throw new Error(`Failed to load ${url} (${resp.status})`);
        // eslint-disable-next-line no-await-in-loop
        const json = await resp.json();
        if (!json || !Array.isArray(json.data) || !Number.isInteger(json.total)) {
          throw new Error(`Invalid index data from ${url}.`);
        }
        if (!json.data.length) break;
        rows.push(...json.data);
        offset += json.data.length;
        total = json.total;
      }
      return rows;
    })();
    request.catch(() => indexCache.delete(url));
    indexCache.set(url, request);
  }
  return indexCache.get(url);
}

export function fetchSheet(name) {
  if (!sheetCache.has(name)) {
    const request = (async () => {
      const resp = await fetch(`/data/${name}.json?limit=1000`);
      if (!resp.ok) throw new Error(`Failed to load ${name} data`);
      const json = await resp.json();
      if (!json || !Array.isArray(json.data)) {
        throw new Error(`Invalid ${name} data. Expected a sheet with a data array.`);
      }
      return json.data;
    })();
    request.catch(() => sheetCache.delete(name));
    sheetCache.set(name, request);
  }
  return sheetCache.get(name);
}

function getImageSrc(src, width) {
  try {
    const url = new URL(src, window.location.href);
    const internal = url.hostname === window.location.hostname
      || /\.aem\.(page|live)$/.test(url.hostname);
    if (!internal) return { src, internal: false };
    const build = (w) => `${url.pathname}?width=${w}&format=webply&optimize=medium`;
    return {
      src: build(width),
      srcset: `${build(Math.round(width / 2))} ${Math.round(width / 2)}w, ${build(width)} ${width}w`,
      internal: true,
    };
  } catch (e) {
    return { src, internal: false };
  }
}

const CARD_SIZES = '(min-width: 1200px) 25vw, (min-width: 600px) 50vw, 100vw';

/**
 * Adds an <img> to the wrapper.
 * @param {Element} wrapper Element with a fixed aspect ratio (avoids layout shift)
 * @param {string} src Image URL
 * @param {string} alt Alternative text
 * @param {number} width Largest rendition width
 * @param {{priority?: boolean, sizes?: string}} options priority marks the LCP image
 */
export function appendImage(wrapper, src, alt = '', width = 750, options = {}) {
  const { priority = false, sizes = CARD_SIZES } = options;
  const image = getImageSrc(src, width);
  const img = createElement('img', '', '', {
    src: image.src,
    alt,
    loading: priority ? 'eager' : 'lazy',
    decoding: priority ? 'sync' : 'async',
    referrerpolicy: 'no-referrer',
  });
  if (priority) img.setAttribute('fetchpriority', 'high');
  if (image.srcset) {
    img.srcset = image.srcset;
    img.sizes = sizes;
  }
  img.addEventListener('error', () => img.remove(), { once: true });
  wrapper.append(img);
}
