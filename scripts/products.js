const DATA_PATH = '/data';
const cache = new Map();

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
 * Derives categories from the products. The optional "categories" sheet
 * (name, image, link, order) only adds artwork, link and ordering.
 * @returns {Promise<object[]>} Categories with name, image, link and product count
 */
export async function getCategories() {
  const [products, meta] = await Promise.all([
    getProducts(),
    fetchSheet('categories').catch(() => []),
  ]);

  const found = new Map();
  products.forEach((product) => {
    if (!product.category) return;
    const key = product.category.toLowerCase();
    const entry = found.get(key) || { name: product.category, count: 0, image: product.image };
    entry.count += 1;
    found.set(key, entry);
  });

  const extras = new Map(meta.map((row) => [String(row.name || '').trim().toLowerCase(), row]));
  return [...found.entries()]
    .map(([key, entry]) => {
      const extra = extras.get(key) || {};
      return {
        name: entry.name,
        count: entry.count,
        image: extra.image || entry.image,
        link: extra.link || `/shop?category=${encodeURIComponent(key)}`,
        order: extra.order ? toNumber(extra.order) : Number.MAX_SAFE_INTEGER,
      };
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
