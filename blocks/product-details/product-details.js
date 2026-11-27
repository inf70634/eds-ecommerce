import createProductCard, { createRating, createStock, createSwatches } from '../../scripts/components/product-card.js';
import {
  CART_EVENT, categoryUrl, COMMERCE_LABELS, MAX_QUANTITY, RELATED_COUNT, ROUTES,
  SITE_NAME, WISHLIST_EVENT,
} from '../../scripts/constants.js';
import { getProducts } from '../../scripts/services/products.js';
import { addToCart, getCartCount } from '../../scripts/services/cart.js';
import { isInWishlist, toggleWishlist } from '../../scripts/services/wishlist.js';
import {
  appendImage, createElement, formatPrice, slugify,
} from '../../scripts/utils.js';

function createBreadcrumb(product) {
  const nav = createElement('nav', 'product-details-breadcrumb', '', { 'aria-label': 'Breadcrumb' });
  const list = createElement('ol');
  const crumbs = [
    { text: 'Shop', href: ROUTES.shop },
    { text: product.category, href: categoryUrl(slugify(product.category)) },
    { text: product.name },
  ].filter((crumb) => crumb.text);

  crumbs.forEach((crumb, index) => {
    const item = createElement('li');
    if (crumb.href) {
      const link = createElement('a', '', crumb.text);
      link.href = crumb.href;
      item.append(link);
    } else {
      item.textContent = crumb.text;
      item.setAttribute('aria-current', 'page');
    }
    if (index < crumbs.length - 1) item.dataset.separator = '/';
    list.append(item);
  });

  nav.append(list);
  return nav;
}

function createGallery(product) {
  const image = createElement('div', 'product-card-image product-details-image');
  if (product.image) appendImage(image, product.image, product.alt || product.name, 1000);
  if (product.isNew) image.append(createElement('span', 'badge product-card-badge', 'New'));
  return image;
}

function createQuantity(max) {
  const wrapper = createElement('div', 'product-details-quantity');
  const label = createElement('label', '', 'Quantity', { for: 'product-details-quantity' });
  const field = createElement('div', 'product-details-stepper');
  const minus = createElement('button', '', '−', { type: 'button', 'aria-label': 'Decrease quantity' });
  const plus = createElement('button', '', '+', { type: 'button', 'aria-label': 'Increase quantity' });
  const input = createElement('input', '', '', {
    id: 'product-details-quantity',
    type: 'number',
    inputmode: 'numeric',
    min: '1',
    max: String(max),
    value: '1',
  });

  const clamp = () => {
    const value = Math.min(Math.max(parseInt(input.value, 10) || 1, 1), max);
    input.value = value;
    minus.disabled = value <= 1;
    plus.disabled = value >= max;
    return value;
  };

  minus.addEventListener('click', () => { input.value = Number(input.value) - 1; clamp(); });
  plus.addEventListener('click', () => { input.value = Number(input.value) + 1; clamp(); });
  input.addEventListener('change', clamp);
  clamp();

  field.append(minus, input, plus);
  wrapper.append(label, field);
  return { wrapper, getValue: clamp };
}

function createActions(product) {
  const actions = createElement('div', 'product-details-actions');
  const soldOut = product.stock <= 0;

  const buy = createElement('div', 'product-details-buy');
  const add = createElement('button', 'button accent', soldOut ? 'Sold out' : 'Add to cart', {
    type: 'button',
  });
  add.disabled = soldOut;

  if (!soldOut) {
    const { wrapper, getValue } = createQuantity(Math.min(product.stock, MAX_QUANTITY));
    buy.append(wrapper);

    let timer;
    add.addEventListener('click', () => {
      addToCart(product, getValue());
      add.textContent = 'Added';
      clearTimeout(timer);
      timer = setTimeout(() => { add.textContent = 'Add to cart'; }, 2000);
    });
  }
  buy.append(add);

  const wish = createElement('button', 'button secondary product-details-wishlist', 'Save to wishlist', {
    type: 'button',
  });
  const sync = () => {
    const saved = isInWishlist(product.sku);
    wish.setAttribute('aria-pressed', String(saved));
    wish.textContent = saved ? 'Saved to wishlist' : 'Save to wishlist';
  };
  sync();
  wish.addEventListener('click', () => toggleWishlist(product));
  window.addEventListener(WISHLIST_EVENT, sync);

  const viewCart = createElement('a', 'button primary product-details-view-cart', '', {
    href: ROUTES.cart,
  });
  const syncCart = () => {
    const count = getCartCount();
    const focused = document.activeElement === viewCart;
    viewCart.textContent = `${COMMERCE_LABELS.viewCart} (${count})`;
    viewCart.hidden = count < 1;
    if (viewCart.hidden && focused) {
      (add.disabled ? wish : add).focus();
    }
  };
  syncCart();
  window.addEventListener(CART_EVENT, syncCart);

  actions.append(buy, viewCart, wish);
  return actions;
}

function createInfo(product) {
  const info = createElement('div', 'product-details-info');
  if (product.category) info.append(createElement('p', 'product-details-category text-muted', product.category));
  info.append(createElement('h1', 'product-details-name', product.name));
  if (product.rating) info.append(createRating(product));
  info.append(createElement('p', 'product-details-price', formatPrice(product.price)));
  if (product.colors.length) {
    const colors = createElement('div', 'product-details-colors');
    colors.append(createElement('span', 'text-muted', 'Colors'), createSwatches(product.colors));
    info.append(colors);
  }
  info.append(createStock(product.stock), createActions(product));
  return info;
}

function createRelated(product, products) {
  const related = products
    .filter((item) => item.sku !== product.sku && item.category === product.category)
    .slice(0, RELATED_COUNT);
  if (!related.length) return null;

  const section = createElement('section', 'product-details-related', '', { 'aria-labelledby': 'product-details-related' });
  const list = createElement('ul', 'product-details-related-list');
  list.append(...related.map((item) => createProductCard(item, { detailed: true })));
  section.append(createElement('h2', '', 'You may also like', { id: 'product-details-related' }), list);
  return section;
}

function showMessage(block, text) {
  const message = createElement('div', 'product-details-empty');
  const link = createElement('a', 'button primary', 'Continue shopping', { href: ROUTES.shop });
  message.append(createElement('p', '', text), link);
  block.replaceChildren(message);
}

export default async function decorate(block) {
  const sku = new URLSearchParams(window.location.search).get('sku');
  block.setAttribute('aria-busy', 'true');

  let products = [];
  try {
    products = await getProducts();
  } catch (e) {
    products = [];
  }
  block.removeAttribute('aria-busy');

  const product = products.find((item) => item.sku === sku);
  if (!product) {
    showMessage(block, sku ? 'We could not find that product.' : 'Choose a product to see its details.');
    return;
  }

  document.title = `${product.name} | ${SITE_NAME}`;

  const layout = createElement('div', 'product-details-layout');
  layout.append(createGallery(product), createInfo(product));
  block.replaceChildren(createBreadcrumb(product), layout);

  const related = createRelated(product, products);
  if (related) block.append(related);
}
