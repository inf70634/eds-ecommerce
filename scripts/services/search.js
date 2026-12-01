import { getProducts } from './products.js';

// Higher weight = stronger match. Every term must match at least one field.
const FIELDS = [
  { weight: 10, get: (p) => p.name },
  { weight: 8, get: (p) => p.sku },
  { weight: 5, get: (p) => p.category },
  { weight: 3, get: (p) => [...p.colors, ...p.sizes].join(' ') },
  { weight: 3, get: (p) => [p.isNew ? 'new arrival' : '', p.bestseller ? 'best seller bestselling' : ''].join(' ') },
  { weight: 1, get: (p) => p.description },
];

function score(product, terms) {
  const values = FIELDS.map((field) => ({
    weight: field.weight,
    text: String(field.get(product) || '').toLowerCase(),
  }));
  let total = 0;
  for (let i = 0; i < terms.length; i += 1) {
    const hit = values.filter((v) => v.text.includes(terms[i]));
    if (!hit.length) return 0;
    total += Math.max(...hit.map((v) => v.weight));
  }
  return total;
}

export default async function searchSite(query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) throw new Error('Enter a product name, SKU, category or keyword.');

  try {
    const products = await getProducts();
    return {
      products: {
        items: products
          .map((product) => ({ product, rank: score(product, terms) }))
          .filter((entry) => entry.rank > 0)
          .sort((a, b) => b.rank - a.rank)
          .map((entry) => entry.product),
        error: '',
      },
    };
  } catch (error) {
    return {
      products: { items: [], error: 'Products could not be loaded. Search again to retry.' },
    };
  }
}
