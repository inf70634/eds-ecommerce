import { emit, readStorage, writeStorage } from '../utils.js';

const STORAGE_KEY = 'planted-wishlist';
export const WISHLIST_EVENT = 'wishlist:change';

export function getWishlist() {
  return readStorage(STORAGE_KEY);
}

export function isInWishlist(sku) {
  return getWishlist().some((item) => item.sku === sku);
}

export function toggleWishlist(product) {
  const items = getWishlist();
  const index = items.findIndex((item) => item.sku === product.sku);
  const saved = index < 0;

  if (saved) {
    items.unshift({
      sku: product.sku,
      name: product.name,
      price: product.price,
      image: product.image,
      alt: product.alt,
      link: product.link,
      addedAt: new Date().toISOString(),
    });
  } else {
    items.splice(index, 1);
  }

  writeStorage(STORAGE_KEY, items);
  emit(WISHLIST_EVENT, { items });
  return saved;
}

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) emit(WISHLIST_EVENT, { items: getWishlist() });
});
