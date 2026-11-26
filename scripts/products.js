const DATA_PATH = '/data';
const cache = new Map();
const priceFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/**
 * @param {number} value Price
 * @returns {string} Price formatted in the store currency
 */
export function formatPrice(value) {
  return priceFormat.format(value);
}

/**
 * @param {string} text Any label, e.g. "Garden Tools"
 * @returns {string} URL-safe slug, e.g. "garden-tools"
 */
export function slugify(text) {
  return String(text)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toBoolean(value) {
  return String(value).trim().toLowerCase() === 'true';
}

function toNumber(value) {
  const number = parseFloat(value);
  return Number.isNaN(number) ? 0 : number;
}

/**
 * Fetches a spreadsheet (served as JSON by Edge Delivery) and caches it per page.
 * @param {string} name Sheet name, e.g. "products"
 * @returns {Promise<object[]>} The sheet rows
 */
function fetchSheet(name) {
  if (!cache.has(name)) {
    const request = (async () => {
      const resp = await fetch(`${DATA_PATH}/${name}.json?limit=1000`);
      if (!resp.ok) throw new Error(`Failed to load ${name} data`);
      const json = await resp.json();
      return json.data || [];
    })();
    request.catch(() => cache.delete(name));
    cache.set(name, request);
  }
  return cache.get(name);
}

/**
 * @returns {Promise<object[]>} Normalized products
 */
export async function getProducts() {
  const rows = await fetchSheet('products');
  return rows
    .filter((row) => row.name)
    .map((row) => ({
      sku: row.sku,
      name: row.name,
      category: (row.category || '').trim(),
      price: toNumber(row.price),
      image: row.image,
      alt: row.alt || '',
      rating: toNumber(row.rating),
      reviews: toNumber(row.reviews),
      stock: toNumber(row.stock),
      colors: (row.colors || '').split(',').map((color) => color.trim()).filter(Boolean),
      isNew: toBoolean(row.isNew),
      bestseller: toBoolean(row.bestseller),
      link: row.link || '',
    }));
}

/**
 * Derives categories from the products sheet alone, so there is nothing else to maintain.
 * The category link is the lowercase name with spaces as dashes, e.g. "Garden Tools"
 * becomes /shop?category=garden-tools. The card image is the first product's image.
 * @returns {Promise<object[]>} Categories with name, slug, image, link and product count
 */
export async function getCategories() {
  const products = await getProducts();

  const found = new Map();
  products.forEach((product) => {
    if (!product.category) return;
    const slug = slugify(product.category);
    const entry = found.get(slug) || {
      name: product.category, slug, count: 0, image: product.image,
    };
    entry.count += 1;
    found.set(slug, entry);
  });

  return [...found.values()]
    .map((entry) => ({ ...entry, link: `/shop?category=${entry.slug}` }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
