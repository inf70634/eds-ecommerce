const STORAGE_KEY = 'planted-wishlist';
export const WISHLIST_EVENT = 'wishlist:change';

function readWishlist() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function writeWishlist(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    // storage can be unavailable (private mode); the wishlist then lives for this page only
  }
  window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: { items } }));
}

/**
 * @returns {object[]} Saved products (sku, name, price, image, alt, link, addedAt),
 * newest first, e.g. for an account page
 */
export function getWishlist() {
  return readWishlist();
}

/**
 * @param {string} sku Product SKU
 * @returns {boolean} Whether the product is saved
 */
export function isInWishlist(sku) {
  return readWishlist().some((item) => item.sku === sku);
}

/**
 * Saves or removes a product.
 * @param {object} product Normalized product from scripts/products.js
 * @returns {boolean} Whether the product is saved after the toggle
 */
export function toggleWishlist(product) {
  const items = readWishlist();
  const index = items.findIndex((item) => item.sku === product.sku);
  if (index >= 0) {
    items.splice(index, 1);
    writeWishlist(items);
    return false;
  }
  items.unshift({
    sku: product.sku,
    name: product.name,
    price: product.price,
    image: product.image,
    alt: product.alt,
    link: product.link,
    addedAt: new Date().toISOString(),
  });
  writeWishlist(items);
  return true;
}

// keep other open tabs in sync
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: { items: readWishlist() } }));
  }
});
