import { WISHLIST_EVENT, WISHLIST_STORAGE_KEY as STORAGE_KEY } from '../constants.js';
import {
  announce, emit, readStorage, writeStorage,
} from '../utils.js';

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

  if (!writeStorage(STORAGE_KEY, items)) {
    announce('Could not update your wishlist. Allow browser storage and try again.');
    return !saved;
  }
  emit(WISHLIST_EVENT, { items });
  return saved;
}

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY || e.key === null) emit(WISHLIST_EVENT, { items: getWishlist() });
});
