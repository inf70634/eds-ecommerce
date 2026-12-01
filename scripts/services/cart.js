import { CART_EVENT, CART_STORAGE_KEY as STORAGE_KEY } from '../constants.js';
import {
  announce, emit, readStorage, writeStorage,
} from '../utils.js';

const countItems = (items) => items.reduce((total, item) => total + item.quantity, 0);
const limitToStock = (quantity, stock) => (stock > 0 ? Math.min(quantity, stock) : quantity);

function saveCart(items) {
  if (!writeStorage(STORAGE_KEY, items)) {
    announce('Could not update your cart. Allow browser storage and try again.');
    return false;
  }
  emit(CART_EVENT, { count: countItems(items) });
  return true;
}

export function clearCart() {
  return saveCart([]);
}

export function getCart() {
  return readStorage(STORAGE_KEY);
}

export function getCartCount() {
  return countItems(getCart());
}

export function getCartSubtotal() {
  return getCart().reduce((total, item) => total + item.price * item.quantity, 0);
}

export function addToCart(product, quantity = 1) {
  if (product.stock <= 0) {
    announce(`${product.name} is out of stock.`);
    return;
  }
  const items = getCart();
  let item = items.find((entry) => entry.sku === product.sku);
  if (!item) {
    item = {
      sku: product.sku,
      quantity: 0,
    };
    items.push(item);
  }
  Object.assign(item, {
    name: product.name,
    price: product.price,
    image: product.image,
    alt: product.alt,
    link: product.link,
    stock: product.stock,
  });
  item.quantity = limitToStock(item.quantity + quantity, product.stock);
  if (!saveCart(items)) return;
  const count = countItems(items);
  announce(`${product.name} added to cart. ${count} ${count === 1 ? 'item' : 'items'} in cart.`);
}

export function removeFromCart(sku) {
  const items = getCart();
  const item = items.find((entry) => entry.sku === sku);
  if (!item) return;
  if (!saveCart(items.filter((entry) => entry !== item))) return;
  announce(`${item.name} removed from cart.`);
}

export function updateQuantity(sku, quantity) {
  if (quantity <= 0) {
    removeFromCart(sku);
    return;
  }
  const items = getCart();
  const item = items.find((entry) => entry.sku === sku);
  if (!item) return;
  item.quantity = limitToStock(quantity, item.stock);
  if (!saveCart(items)) return;
  announce(`${item.name} quantity ${item.quantity}.`);
}

window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY || e.key === null) emit(CART_EVENT, { count: getCartCount() });
});
