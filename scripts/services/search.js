import {
  SEARCH_EXCLUDED_PATHS, SEARCH_INDEX_LIMIT, SEARCH_INDEX_URL,
} from '../constants.js';
import { getProducts } from './products.js';

let indexRequest;

async function fetchIndexedPages() {
  const pages = [];
  const loadPage = async (offset) => {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(SEARCH_INDEX_LIMIT),
    });
    const response = await fetch(`${SEARCH_INDEX_URL}?${params}`);
    if (!response.ok) throw new Error(`Search index request failed (${response.status}).`);

    const result = await response.json();
    if (!Array.isArray(result.data) || !Number.isInteger(result.total)
      || result.total < 0 || result.offset !== offset
      || result.data.length > SEARCH_INDEX_LIMIT
      || offset + result.data.length > result.total) {
      throw new Error('The search index returned invalid pagination data.');
    }
    if (!result.data.length && offset < result.total) {
      throw new Error('The search index could not be loaded completely.');
    }
    if (result.data.some((page) => !page || typeof page.path !== 'string'
      || !page.path.startsWith('/') || page.path.startsWith('//')
      || page.path.includes('\\'))) {
      throw new Error('The search index returned an invalid page path.');
    }
    pages.push(...result.data);
    const nextOffset = offset + result.data.length;
    return nextOffset < result.total ? loadPage(nextOffset) : pages;
  };
  await loadPage(0);

  return pages.filter((page) => {
    const path = page.path.split(/[?#]/)[0].replace(/\/$/, '') || '/';
    return !SEARCH_EXCLUDED_PATHS.some((excluded) => (
      path === excluded || path.startsWith(`${excluded}/`)
    )) && !/\bnoindex\b/i.test(page.robots || '');
  });
}

function getIndexedPages() {
  if (!indexRequest) {
    indexRequest = fetchIndexedPages();
    indexRequest.catch(() => { indexRequest = undefined; });
  }
  return indexRequest;
}

export default async function searchSite(query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) throw new Error('Enter a product name, SKU or topic.');

  const matches = (values) => {
    const text = values.join(' ').toLowerCase();
    return terms.every((term) => text.includes(term));
  };
  const [products, pages] = await Promise.allSettled([getProducts(), getIndexedPages()]);

  return {
    products: {
      items: products.status === 'fulfilled'
        ? products.value.filter((product) => matches([
          product.name, product.sku, product.category,
        ])) : [],
      error: products.status === 'rejected'
        ? 'Products could not be loaded. Search again to retry.' : '',
    },
    pages: {
      items: pages.status === 'fulfilled'
        ? pages.value.filter((page) => matches([
          page.title, page.description, page.category,
        ])) : [],
      error: pages.status === 'rejected'
        ? 'Guides and pages could not be loaded. Search again to retry.' : '',
    },
  };
}
