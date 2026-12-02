import {
  CATEGORIES_INDEX_URL, categoryUrl, DEFAULT_STOCK, LIMITED_STOCK, PRODUCTS_INDEX_URL,
} from '../constants.js';
import {
  fetchIndex, slugify, toBoolean, toNumber,
} from '../utils.js';

const cleanPath = (path) => String(path || '').split(/[?#]/)[0].replace(/\/$/, '');
const pick = (row, ...keys) => keys.map((key) => row[key]).find((value) => value !== undefined && value !== '');

function toStock(value) {
  const text = String(value ?? '').trim().toLowerCase();
  if (/^(out|sold|no)/.test(text)) return 0;
  if (/^(in|yes|available)/.test(text)) return DEFAULT_STOCK;
  if (/^(limited|low)/.test(text)) return LIMITED_STOCK;
  return toNumber(text);
}

export function normalizeProduct(row) {
  const name = String(pick(row, 'name', 'product-name', 'title') || '').trim();
  const path = cleanPath(row.path);
  const priceText = String(pick(row, 'price', 'product-price') ?? '')
    .replace(/[\s,\u20b9$]/g, '');
  const price = Number(priceText);
  if (!/^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(priceText) || !Number.isFinite(price)) {
    throw new Error(`The price of ${name || path || 'this product'} is invalid. Check product-price.`);
  }
  return {
    sku: String(pick(row, 'sku', 'product-id') || path).trim(),
    name,
    category: String(row.category || '').trim(),
    price,
    image: row.image || row['og:image'],
    alt: name,
    description: row.description || '',
    rating: toNumber(row.rating),
    reviews: toNumber(row.reviews),
    stock: toStock(row.stock),
    colors: String(row.colors || '').split(',').map((color) => color.trim()).filter(Boolean),
    sizes: String(pick(row, 'size', 'product-size') || '').split(',').map((size) => size.trim()).filter(Boolean),
    isNew: toBoolean(pick(row, 'isNew', 'is-new')),
    bestseller: toBoolean(pick(row, 'bestseller', 'best-selling')),
    path,
    link: path,
  };
}

export async function getProducts() {
  const rows = await fetchIndex(PRODUCTS_INDEX_URL);
  return rows
    .filter((row) => row.path && pick(row, 'name', 'product-name', 'title'))
    .map(normalizeProduct);
}

export async function getProductByPath(path) {
  const target = cleanPath(path);
  const products = await getProducts();
  return products.find((product) => product.path === target);
}

export async function getCategories() {
  const [rows, products] = await Promise.all([fetchIndex(CATEGORIES_INDEX_URL), getProducts()]);

  return rows
    .filter((row) => row.path && pick(row, 'name', 'category-name', 'title'))
    .map((row) => {
      const name = String(pick(row, 'name', 'category-name', 'title')).trim();
      const pathSlug = cleanPath(row.path).split('/').pop();
      const slug = slugify(name) || pathSlug;
      const matching = products.filter((product) => {
        const productSlug = slugify(product.category);
        return productSlug === slug || productSlug === pathSlug;
      });
      return {
        name,
        slug,
        description: row.description || '',
        count: matching.length,
        image: row.image || matching[0]?.image || '',
        link: categoryUrl(pathSlug),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
