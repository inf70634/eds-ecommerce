import { loadCSS } from '../../scripts/aem.js';
import {
  ACCOUNT_SECTIONS,
  COMMERCE_LABELS,
  ORDERS_EVENT,
  ORDERS_STORAGE_KEY,
  PROFILE_STORAGE_KEY,
  ROUTES,
  WISHLIST_EVENT,
} from '../../scripts/constants.js';
import {
  createCustomerFields, getCustomerValues, validateCustomerForm,
} from '../../scripts/components/customer-form.js';
import { createShopLink } from '../../scripts/components/order-summary.js';
import { getProfile, saveProfile } from '../../scripts/services/account.js';
import { getOrders } from '../../scripts/services/orders.js';
import { getWishlist, toggleWishlist } from '../../scripts/services/wishlist.js';
import { appendImage, createElement, formatPrice } from '../../scripts/utils.js';

function createProfile() {
  const form = createElement('form', 'commerce-form');
  const message = createElement('p', 'commerce-message', '', { role: 'status' });
  const submit = createElement('button', 'button primary', 'Save profile', { type: 'submit' });
  form.append(createCustomerFields(getProfile(), { addressRequired: false }), submit, message);
  form.addEventListener('input', (event) => event.target.setCustomValidity?.(''));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateCustomerForm(form)) return;
    try {
      saveProfile(getCustomerValues(form));
      message.textContent = 'Demo profile saved in this browser.';
    } catch (error) {
      message.textContent = error.message;
    }
  });
  return form;
}

function createEmptyState(title, text) {
  const empty = createElement('div', 'account-empty');
  empty.append(
    createElement('h3', '', title),
    createElement('p', '', text),
    createShopLink(),
  );
  return empty;
}

function renderWishlist(host, count) {
  const active = host.contains(document.activeElement);
  const items = getWishlist();
  count.textContent = `${items.length} saved ${items.length === 1 ? 'item' : 'items'}`;
  const list = createElement('ul', 'account-list');
  items.forEach((item, index) => {
    const row = createElement('li', 'account-wishlist-item');
    const image = createElement('div', 'account-product-image');
    if (item.image) appendImage(image, item.image, '', 200, { priority: index === 0, sizes: '64px' });
    const info = createElement('div', 'account-product-info');
    const title = createElement('h3');
    title.append(createElement('a', '', item.name, { href: item.link || ROUTES.shop }));
    info.append(title, createElement('p', 'text-muted', formatPrice(item.price)));
    const remove = createElement('button', 'account-remove', 'Remove', {
      type: 'button', 'aria-label': `Remove ${item.name} from wishlist`,
    });
    remove.addEventListener('click', () => toggleWishlist(item));
    row.append(image, info, remove);
    list.append(row);
  });
  host.replaceChildren(items.length ? list : createEmptyState(
    'Room for a few favorites',
    'Your wishlist is empty. Save something you love while you explore the shop.',
  ));
  if (active) (host.querySelector('button') || host.closest('section').querySelector('h2')).focus();
}

function renderOrders(host, count) {
  try {
    const orders = getOrders();
    count.textContent = `${orders.length} demo ${orders.length === 1 ? 'order' : 'orders'}`;
    const list = createElement('ul', 'account-orders');
    orders.forEach((order) => {
      const row = createElement('li');
      const details = createElement('details');
      const summary = createElement('summary');
      const heading = createElement('span', 'account-order-heading');
      const date = createElement('time', 'account-order-date', new Date(order.createdAt).toLocaleDateString(), {
        datetime: order.createdAt,
      });
      heading.append(createElement('span', 'account-order-status', order.status), date);
      summary.append(
        heading,
        createElement('strong', 'account-order-total', formatPrice(order.total)),
        createElement('span', 'account-order-toggle', 'Details'),
      );
      const items = createElement('ul', 'account-order-items');
      order.items.forEach((item) => {
        const line = createElement('li');
        line.append(
          createElement('a', '', `${item.name} x ${item.quantity}`, { href: item.link || ROUTES.shop }),
          createElement('span', '', formatPrice(item.price * item.quantity)),
        );
        items.append(line);
      });
      details.append(
        summary,
        createElement('p', 'account-order-id', `Order ${order.id}`),
        items,
        createElement('p', 'account-order-note text-muted', 'Demo order only. No payment or delivery.'),
      );
      row.append(details);
      list.append(row);
    });
    host.replaceChildren(orders.length ? list : createEmptyState(
      'Your next favorite is waiting',
      'No demo orders yet. Explore the collection and start with something green.',
    ));
  } catch (error) {
    count.textContent = 'Orders unavailable';
    host.replaceChildren(createElement('p', 'commerce-message', error.message, { role: 'alert' }));
  }
}

function createSection({ id, label, description }, index) {
  const section = createElement('section', `account-section account-section-${id}`, '', {
    id, 'aria-labelledby': `account-${id}`,
  });
  const header = createElement('div', 'account-section-header');
  const title = createElement('h2', '', label, { id: `account-${id}`, tabindex: '-1' });
  header.append(
    createElement('span', 'account-section-number', String(index + 1).padStart(2, '0')),
    title,
    createElement('p', 'text-muted', description),
  );
  const body = createElement('div', 'account-section-body');
  section.append(header, body);
  return { section, body };
}

export default async function decorate(block) {
  await loadCSS(`${window.hlx.codeBasePath}/styles/commerce.css`);
  const hero = createElement('div', 'account-hero');
  const intro = createElement('div', 'account-intro');
  intro.append(
    createElement('p', 'account-eyebrow', 'A space of your own'),
    createElement('h1', '', 'My account'),
    createElement('p', '', 'Your details, favorite finds and little green beginnings.'),
  );
  const shop = createShopLink();
  shop.className = 'button primary';
  hero.append(intro, shop);
  const nav = createElement('nav', 'account-nav', '', { 'aria-label': 'Account sections' });
  const counts = new Map();
  const panels = ACCOUNT_SECTIONS.map((config, index) => {
    const link = createElement('a', 'account-nav-card', '', { href: `#${config.id}` });
    const count = createElement('span', 'account-nav-count', 'Personal details');
    counts.set(config.id, count);
    link.append(
      createElement('span', 'account-nav-label', config.label),
      count,
      createElement('span', 'account-nav-arrow', '\u2197', { 'aria-hidden': 'true' }),
    );
    nav.append(link);
    return createSection(config, index);
  });
  const [profile, wishlist, orders] = panels;
  const renderProfile = () => {
    try {
      profile.body.replaceChildren(createProfile());
    } catch (error) {
      profile.body.replaceChildren(createElement('p', '', error.message, { role: 'alert' }));
    }
  };
  renderProfile();
  const dashboard = createElement('div', 'account-dashboard');
  dashboard.append(...panels.map(({ section }) => section));
  block.replaceChildren(
    hero,
    nav,
    createElement('p', 'commerce-notice', COMMERCE_LABELS.demoNotice),
    dashboard,
  );
  const updateWishlist = () => renderWishlist(wishlist.body, counts.get('wishlist'));
  const updateOrders = () => renderOrders(orders.body, counts.get('orders'));
  updateWishlist();
  updateOrders();
  window.addEventListener(WISHLIST_EVENT, updateWishlist);
  window.addEventListener(ORDERS_EVENT, updateOrders);
  window.addEventListener('storage', (event) => {
    if (event.key === ORDERS_STORAGE_KEY || event.key === null) updateOrders();
    if (event.key === PROFILE_STORAGE_KEY || event.key === null) renderProfile();
  });
  const target = panels.find(({ section }) => `#${section.id}` === window.location.hash);
  if (target) {
    target.section.scrollIntoView();
    target.section.querySelector('h2').focus({ preventScroll: true });
  }
}
