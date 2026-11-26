const STORAGE_KEY = 'planted-cart';
export const CART_EVENT = 'cart:change';

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (e) {
    return [];
  }
}

function countItems(items) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

function notify(items) {
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { count: countItems(items) } }));
}

/**
 * Announces a message to screen readers through a polite live region. While a modal
 * dialog is open everything outside it is inert, so the region lives inside the dialog.
 * @param {string} message Text to announce
 */
function announce(message) {
  const host = document.querySelector('dialog[open]') || document.body;
  let liveRegion = host.querySelector(':scope > .cart-live');
  if (!liveRegion) {
    liveRegion = document.createElement('div');
    liveRegion.className = 'cart-live sr-only';
    liveRegion.setAttribute('role', 'status');
    host.append(liveRegion);
  }
  liveRegion.textContent = '';
  // the region must change after it exists for the message to be read
  setTimeout(() => { liveRegion.textContent = message; }, 100);
}

/**
 * @returns {number} Total quantity of items in the cart
 */
export function getCartCount() {
  return countItems(readCart());
}

/**
 * @returns {object[]} Cart items (sku, name, price, image, alt, link, stock, quantity)
 */
export function getCart() {
  return readCart();
}

/**
 * @returns {number} Sum of price × quantity
 */
export function getCartSubtotal() {
  return readCart().reduce((total, item) => total + item.price * item.quantity, 0);
}

function saveCart(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    // storage can be unavailable (private mode); the cart then lives for this page only
  }
  notify(items);
}

function clampQuantity(quantity, stock) {
  return stock > 0 ? Math.min(quantity, stock) : quantity;
}

/**
 * Adds a product to the cart, capped at the available stock.
 * @param {object} product Normalized product from scripts/products.js
 * @param {number} quantity Quantity to add
 */
export function addToCart(product, quantity = 1) {
  const items = readCart();
  let item = items.find((entry) => entry.sku === product.sku);
  if (!item) {
    item = {
      sku: product.sku,
      name: product.name,
      price: product.price,
      image: product.image,
      alt: product.alt,
      link: product.link,
      stock: product.stock,
      quantity: 0,
    };
    items.push(item);
  }
  item.quantity = clampQuantity(item.quantity + quantity, product.stock);
  saveCart(items);
  const count = countItems(items);
  announce(`${product.name} added to cart. ${count} ${count === 1 ? 'item' : 'items'} in cart.`);
}

/**
 * Removes an item from the cart.
 * @param {string} sku Product SKU
 */
export function removeFromCart(sku) {
  const items = readCart();
  const item = items.find((entry) => entry.sku === sku);
  if (!item) return;
  saveCart(items.filter((entry) => entry !== item));
  announce(`${item.name} removed from cart.`);
}

/**
 * Sets the quantity of an item, capped at its stock. Zero removes it.
 * @param {string} sku Product SKU
 * @param {number} quantity New quantity
 */
export function updateQuantity(sku, quantity) {
  const items = readCart();
  const item = items.find((entry) => entry.sku === sku);
  if (!item) return;
  if (quantity <= 0) {
    removeFromCart(sku);
    return;
  }
  item.quantity = clampQuantity(quantity, item.stock);
  saveCart(items);
  announce(`${item.name} quantity ${item.quantity}.`);
}

// keep other open tabs in sync
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) notify(readCart());
});
