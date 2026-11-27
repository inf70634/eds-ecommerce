import { loadCSS } from '../aem.js';
import { CART_EVENT, COMMERCE_LABELS, ROUTES } from '../constants.js';
import {
  getCart, getCartSubtotal, removeFromCart, updateQuantity,
} from '../services/cart.js';
import { appendImage, createElement, formatPrice } from '../utils.js';
import { createShopLink } from './order-summary.js';

let dialog;
let opener;

function createAction(action, text, label) {
  const button = createElement('button', `cart-drawer-action cart-drawer-${action}`, text, { type: 'button' });
  button.dataset.action = action;
  if (label) button.setAttribute('aria-label', label);
  return button;
}

function createItem(item) {
  const li = createElement('li', 'cart-drawer-item');
  li.dataset.sku = item.sku;

  const image = createElement('div', 'cart-drawer-image');
  if (item.image) appendImage(image, item.image, '', 150);

  const name = createElement('p', 'cart-drawer-name');
  if (item.link) {
    const link = createElement('a', '', item.name);
    link.href = item.link;
    name.append(link);
  } else {
    name.textContent = item.name;
  }

  const increase = createAction('increase', '+', `Increase quantity of ${item.name}`);
  increase.disabled = item.stock > 0 && item.quantity >= item.stock;
  const quantity = createElement('div', 'cart-drawer-qty', '', {
    role: 'group',
    'aria-label': `Quantity of ${item.name}`,
  });
  quantity.append(
    createAction('decrease', '−', `Decrease quantity of ${item.name}`),
    createElement('span', 'cart-drawer-qty-value', String(item.quantity)),
    increase,
  );

  const remove = createAction('remove', 'Remove');
  remove.append(createElement('span', 'sr-only', ` ${item.name}`));

  const info = createElement('div', 'cart-drawer-info');
  info.append(
    name,
    createElement('p', 'cart-drawer-price text-muted', formatPrice(item.price)),
    quantity,
    remove,
  );

  li.append(image, info, createElement('p', 'cart-drawer-line-total', formatPrice(item.price * item.quantity)));
  return li;
}

function render() {
  const items = getCart();
  const count = items.reduce((total, item) => total + item.quantity, 0);

  const active = dialog.contains(document.activeElement) ? document.activeElement : null;
  const focusSku = active?.closest('[data-sku]')?.dataset.sku;
  const focusAction = active?.dataset.action;

  dialog.querySelector('.cart-drawer-title').textContent = count ? `Your cart (${count})` : 'Your cart';
  dialog.querySelector('.cart-drawer-list').replaceChildren(...items.map(createItem));
  dialog.querySelector('.cart-drawer-empty').hidden = items.length > 0;
  dialog.querySelector('.cart-drawer-footer').hidden = !items.length;
  dialog.querySelector('.cart-drawer-subtotal-value').textContent = formatPrice(getCartSubtotal());

  if (focusSku && focusAction) {
    const row = [...dialog.querySelectorAll('[data-sku]')].find((li) => li.dataset.sku === focusSku);
    const target = row?.querySelector(`[data-action="${focusAction}"]:not(:disabled)`)
      || row?.querySelector('[data-action]:not(:disabled)');
    (target || dialog.querySelector('.cart-drawer-title')).focus();
  }
}

function handleClick(e) {
  if (e.target === dialog) {
    dialog.close();
    return;
  }

  const button = e.target.closest('[data-action]');
  if (!button) return;

  const row = button.closest('[data-sku]');
  const sku = row?.dataset.sku;
  const quantity = parseInt(row?.querySelector('.cart-drawer-qty-value')?.textContent, 10);

  switch (button.dataset.action) {
    case 'close':
      dialog.close();
      break;
    case 'increase':
      updateQuantity(sku, quantity + 1);
      break;
    case 'decrease':
      updateQuantity(sku, quantity - 1);
      break;
    case 'remove':
      removeFromCart(sku);
      break;
    default:
  }
}

function build() {
  dialog = createElement('dialog', 'cart-drawer', '', { 'aria-labelledby': 'cart-drawer-title' });

  const title = createElement('h2', 'cart-drawer-title', 'Your cart', { id: 'cart-drawer-title', tabindex: '-1' });
  const close = createAction('close', '', 'Close cart');
  close.innerHTML = '<span aria-hidden="true">&times;</span>';
  const header = createElement('div', 'cart-drawer-header');
  header.append(title, close);

  const empty = createElement('div', 'cart-drawer-empty');
  empty.append(createElement('p', '', 'Your cart is empty.'), createShopLink());

  const subtotal = createElement('p', 'cart-drawer-subtotal');
  subtotal.append(createElement('span', '', 'Subtotal'), createElement('span', 'cart-drawer-subtotal-value'));
  const checkout = createElement('a', 'button primary', 'Checkout');
  checkout.href = ROUTES.checkout;
  const footer = createElement('div', 'cart-drawer-footer');
  const keepShopping = createShopLink();
  keepShopping.className = 'cart-drawer-continue';
  footer.append(
    subtotal,
    createElement('p', 'cart-drawer-note text-muted', 'Demo checkout. No payment, shipping or taxes.'),
    createElement('a', 'button secondary', COMMERCE_LABELS.viewCart, { href: ROUTES.cart }),
    checkout,
    keepShopping,
  );

  const panel = createElement('div', 'cart-drawer-panel');
  panel.append(header, empty, createElement('ul', 'cart-drawer-list'), footer);
  dialog.append(panel);
  document.body.append(dialog);

  dialog.addEventListener('click', handleClick);
  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    opener?.focus();
  });
  window.addEventListener(CART_EVENT, () => {
    if (dialog.open) render();
  });
}

export default async function openCartDrawer(trigger) {
  opener = trigger;
  await loadCSS(`${window.hlx.codeBasePath}/styles/cart-drawer.css`);
  if (!dialog) build();
  render();
  document.body.style.overflow = 'hidden';
  dialog.showModal();
}
