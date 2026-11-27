import {
  categoryUrl, productUrl, SHEETS,
} from '../constants.js';
import {
  fetchSheet, slugify, toBoolean, toNumber,
} from '../utils.js';

export async function getProducts() {
  const rows = await fetchSheet(SHEETS.products);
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
      link: productUrl(row.sku),
    }));
}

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
    .map((entry) => ({ ...entry, link: categoryUrl(entry.slug) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
