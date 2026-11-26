import { createOptimizedPicture, loadCSS } from './aem.js';
import {
  CART_EVENT, getCart, getCartSubtotal, removeFromCart, updateQuantity,
} from './cart.js';
import { formatPrice } from './products.js';

let dialog;
let opener;

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function actionButton(action, text, label) {
  const button = element('button', `cart-drawer-action cart-drawer-${action}`, text);
  button.type = 'button';
  button.dataset.action = action;
  if (label) button.setAttribute('aria-label', label);
  return button;
}

function createItem(item) {
  const li = element('li', 'cart-drawer-item');
  li.dataset.sku = item.sku;

  // the name is right next to it, so the image is decorative
  const image = element('div', 'cart-drawer-image');
  if (item.image) {
    const picture = createOptimizedPicture(item.image, '', false, [{ width: '150' }]);
    picture.querySelector('img').addEventListener('error', () => picture.remove(), { once: true });
    image.append(picture);
  }

  const info = element('div', 'cart-drawer-info');
  const name = element('p', 'cart-drawer-name');
  if (item.link) {
    const link = element('a', '', item.name);
    link.href = item.link;
    name.append(link);
  } else {
    name.textContent = item.name;
  }
  info.append(name, element('p', 'cart-drawer-price text-muted', formatPrice(item.price)));

  const quantity = element('div', 'cart-drawer-qty');
  quantity.setAttribute('role', 'group');
  quantity.setAttribute('aria-label', `Quantity of ${item.name}`);
  const increase = actionButton('increase', '+', `Increase quantity of ${item.name}`);
  increase.disabled = item.stock > 0 && item.quantity >= item.stock;
  quantity.append(
    actionButton('decrease', '−', `Decrease quantity of ${item.name}`),
    element('span', 'cart-drawer-qty-value', String(item.quantity)),
    increase,
  );

  const remove = actionButton('remove', 'Remove');
  remove.append(element('span', 'sr-only', ` ${item.name}`));
  info.append(quantity, remove);

  li.append(image, info, element('p', 'cart-drawer-line-total', formatPrice(item.price * item.quantity)));
  return li;
}

function render() {
  const items = getCart();
  const count = items.reduce((total, item) => total + item.quantity, 0);

  // re-rendering replaces the buttons, so remember which one had focus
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
    // the item was removed: move focus to the heading instead of losing it
    (target || dialog.querySelector('.cart-drawer-title')).focus();
  }
}

function build() {
  dialog = element('dialog', 'cart-drawer');
  dialog.setAttribute('aria-labelledby', 'cart-drawer-title');

  const panel = element('div', 'cart-drawer-panel');

  const header = element('div', 'cart-drawer-header');
  const title = element('h2', 'cart-drawer-title', 'Your cart');
  title.id = 'cart-drawer-title';
  title.tabIndex = -1;
  const close = actionButton('close', '', 'Close cart');
  close.innerHTML = '<span aria-hidden="true">&times;</span>';
  header.append(title, close);

  const empty = element('div', 'cart-drawer-empty');
  const keepShopping = actionButton('continue', 'Continue shopping');
  keepShopping.className = 'button secondary';
  empty.append(element('p', '', 'Your cart is empty.'), keepShopping);

  const list = element('ul', 'cart-drawer-list');

  const footer = element('div', 'cart-drawer-footer');
  const subtotal = element('p', 'cart-drawer-subtotal');
  subtotal.append(element('span', '', 'Subtotal'), element('span', 'cart-drawer-subtotal-value'));
  const checkout = element('a', 'button primary', 'Checkout');
  checkout.href = '/checkout';
  footer.append(
    subtotal,
    element('p', 'cart-drawer-note text-muted', 'Shipping and taxes calculated at checkout.'),
    checkout,
  );

  panel.append(header, empty, list, footer);
  dialog.append(panel);
  document.body.append(dialog);

  dialog.addEventListener('click', (e) => {
    // a click on the dialog itself (not the panel) is a click on the backdrop
    if (e.target === dialog) {
      dialog.close();
      return;
    }
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const { action } = button.dataset;
    const sku = button.closest('[data-sku]')?.dataset.sku;
    const quantity = parseInt(button.closest('[data-sku]')?.querySelector('.cart-drawer-qty-value')?.textContent, 10);
    if (action === 'close' || action === 'continue') dialog.close();
    else if (action === 'increase') updateQuantity(sku, quantity + 1);
    else if (action === 'decrease') updateQuantity(sku, quantity - 1);
    else if (action === 'remove') removeFromCart(sku);
  });

  dialog.addEventListener('close', () => {
    document.body.style.overflow = '';
    opener?.focus();
  });

  window.addEventListener(CART_EVENT, () => {
    if (dialog.open) render();
  });
}

/**
 * Opens the mini cart drawer. Loaded on demand from the header so it costs nothing
 * on page load.
 * @param {HTMLElement} trigger The element that opened the drawer, focused again on close
 */
export default async function openCartDrawer(trigger) {
  opener = trigger;
  await loadCSS(`${window.hlx.codeBasePath}/styles/cart-drawer.css`);
  if (!dialog) build();
  render();
  document.body.style.overflow = 'hidden';
  dialog.showModal();
}
