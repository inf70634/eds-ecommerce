import { COMMERCE_LABELS, productUrl, ROUTES } from '../constants.js';
import { createElement, formatPrice } from '../utils.js';

export function createShopLink() {
  return createElement('a', 'button secondary', COMMERCE_LABELS.continueShopping, { href: ROUTES.shop });
}

export default function createOrderSummary(items, { checkout = false } = {}) {
  const summary = createElement('aside', 'commerce-summary', '', { 'aria-label': 'Order summary' });
  const list = createElement('ul', 'commerce-summary-items');
  items.forEach((item) => {
    const row = createElement('li');
    row.append(
      createElement('a', '', `${item.name} x ${item.quantity}`, { href: productUrl(item.sku) }),
      createElement('span', '', formatPrice(item.price * item.quantity)),
    );
    list.append(row);
  });
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const price = createElement('p', 'commerce-total');
  price.append(
    createElement('strong', '', checkout ? 'Demo total' : COMMERCE_LABELS.subtotal),
    createElement('strong', '', formatPrice(total)),
  );
  summary.append(createElement('h2', '', 'Order summary'), list, price);
  if (checkout) {
    summary.append(createElement('p', 'text-muted', 'No payment will be taken. Shipping and tax are not calculated in this demo.'));
  } else {
    summary.append(createElement('a', 'button primary', 'Checkout', { href: ROUTES.checkout }));
  }
  return summary;
}
