import { loadCSS } from '../../scripts/aem.js';
import { CART_EVENT, ROUTES } from '../../scripts/constants.js';
import createOrderSummary, { createShopLink } from '../../scripts/components/order-summary.js';
import { getCart, removeFromCart, updateQuantity } from '../../scripts/services/cart.js';
import { appendImage, createElement, formatPrice } from '../../scripts/utils.js';

function createItem(item) {
  const row = createElement('li', 'cart-item');
  row.dataset.sku = item.sku;
  const image = createElement('div', 'cart-image');
  if (item.image) appendImage(image, item.image, '', 200);
  const details = createElement('div', 'cart-info');
  const title = createElement('h2');
  title.append(createElement('a', '', item.name, { href: item.link || ROUTES.shop }));
  const controls = createElement('div', 'cart-quantity', '', {
    role: 'group', 'aria-label': `Quantity of ${item.name}`,
  });
  ['decrease', 'increase', 'remove'].forEach((action) => {
    const text = { decrease: '-', increase: '+', remove: 'Remove' }[action];
    const button = createElement('button', '', text, {
      type: 'button', 'aria-label': `${action} ${item.name}`,
    });
    button.dataset.action = action;
    if (action === 'increase') button.disabled = item.stock <= 0 || item.quantity >= item.stock;
    if (action === 'increase') controls.append(createElement('span', '', String(item.quantity)));
    controls.append(button);
  });
  details.append(title, createElement('p', 'text-muted', formatPrice(item.price)), controls);
  row.append(image, details, createElement('p', 'cart-line-total', formatPrice(item.price * item.quantity)));
  return row;
}

export default async function decorate(block) {
  await loadCSS(`${window.hlx.codeBasePath}/styles/commerce.css`);
  const heading = createElement('h1', '', 'Your cart', { tabindex: '-1' });
  const body = createElement('div', 'commerce-layout');
  block.replaceChildren(heading, body);
  const render = () => {
    const active = block.contains(document.activeElement) ? document.activeElement : null;
    const sku = active?.closest('[data-sku]')?.dataset.sku;
    const action = active?.dataset.action;
    const items = getCart();
    if (items.length) {
      const list = createElement('ul', 'cart-items');
      list.append(...items.map(createItem));
      body.replaceChildren(list, createOrderSummary(items));
    } else {
      const empty = createElement('div', 'commerce-empty');
      empty.append(createElement('p', '', 'Your cart is empty.'), createShopLink());
      body.replaceChildren(empty);
    }
    if (sku) {
      const row = [...body.querySelectorAll('[data-sku]')].find((item) => item.dataset.sku === sku);
      (row?.querySelector(`[data-action="${action}"]:not(:disabled)`)
        || row?.querySelector('button:not(:disabled)') || heading).focus();
    }
  };
  body.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { sku } = button.closest('[data-sku]').dataset;
    const item = getCart().find((entry) => entry.sku === sku);
    if (!item) return;
    if (button.dataset.action === 'remove') removeFromCart(sku);
    else updateQuantity(sku, item.quantity + (button.dataset.action === 'increase' ? 1 : -1));
  });
  window.addEventListener(CART_EVENT, render);
  render();
}
