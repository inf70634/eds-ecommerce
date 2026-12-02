import { ORDERS_EVENT, ORDERS_STORAGE_KEY } from '../constants.js';
import { emit, readSavedData, saveData } from '../utils.js';
import { clearCart, getCart } from './cart.js';
import { getProducts } from './products.js';

export function getOrders() {
  const orders = readSavedData(ORDERS_STORAGE_KEY, []);
  if (!Array.isArray(orders)) {
    throw new Error('Saved orders are invalid. Clear the saved order data and try again.');
  }
  return orders;
}

export async function getCheckoutItems() {
  const cart = getCart();
  if (!cart.length) throw new Error('Your cart is empty. Add products before checking out.');
  const products = await getProducts();
  if (JSON.stringify(cart) !== JSON.stringify(getCart())) {
    throw new Error('Your cart changed. Review it and try again.');
  }
  return cart.map((item) => {
    const product = products.find((entry) => entry.sku === item.sku);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1
      || item.quantity > product.stock) {
      throw new Error(`${item.name} is unavailable in the requested quantity. Update your cart.`);
    }
    if (!Number.isFinite(product.price) || product.price < 0) {
      throw new Error(`The price of ${item.name} is unavailable. Please try again later.`);
    }
    return { ...product, quantity: item.quantity };
  });
}

export async function placeDemoOrder(customer, expectedItems) {
  const items = await getCheckoutItems();
  if (JSON.stringify(items) !== JSON.stringify(expectedItems)) {
    throw new Error('Your cart or product prices changed. Reload checkout to review the latest total.');
  }
  const order = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'Demo order',
    customer,
    items,
    total: items.reduce((total, item) => total + item.price * item.quantity, 0),
  };
  saveData(ORDERS_STORAGE_KEY, [order, ...getOrders()]);
  const cartCleared = clearCart();
  emit(ORDERS_EVENT);
  return { order, cartCleared };
}
