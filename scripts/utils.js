import { createOptimizedPicture } from './aem.js';
import { LISTING_FALLBACK_COLUMNS, LISTING_ROWS } from './constants.js';

const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const sheetCache = new Map();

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
  const number = parseFloat(value);
  return Number.isNaN(number) ? 0 : number;
}

export function toBoolean(value) {
  return String(value).trim().toLowerCase() === 'true';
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

export function appendImage(wrapper, src, alt = '', width = 750) {
  const picture = createOptimizedPicture(src, alt, false, [{ width: String(width) }]);
  const img = picture.querySelector('img');
  img.addEventListener('error', () => picture.remove(), { once: true });
  img.addEventListener('load', () => wrapper.classList.add('is-loaded'), { once: true });
  wrapper.append(picture);
}
