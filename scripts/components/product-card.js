import { LOW_STOCK, WISHLIST_EVENT } from '../constants.js';
import { addToCart } from '../services/cart.js';
import { isInWishlist, toggleWishlist } from '../services/wishlist.js';
import { appendImage, createElement, formatPrice } from '../utils.js';

const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4 6.3 4c2.2 0 3.6 1.2 4.4 2.4h2.6C14.1 5.2 15.5 4 17.7 4c4 0 5.9 4.4 4.3 7.7C19.5 16.4 12 21 12 21z"/></svg>';

function createImage(product, priority) {
  const wrapper = createElement('div', 'product-card-image');
  if (product.image) appendImage(wrapper, product.image, product.alt, 750, { priority });
  if (product.isNew) wrapper.append(createElement('span', 'badge product-card-badge', 'New'));
  return wrapper;
}

export function createRating({ rating, reviews }) {
  const stars = createElement('span', 'product-card-stars', '', { 'aria-hidden': 'true' });
  stars.style.setProperty('--rating', Math.min(Math.max(rating, 0), 5));
  const count = createElement('span', 'text-muted', `(${reviews})`, { 'aria-hidden': 'true' });
  const label = createElement('span', 'sr-only', `Rated ${rating} out of 5 from ${reviews} reviews`);
  const wrapper = createElement('p', 'product-card-rating');
  wrapper.append(stars, count, label);
  return wrapper;
}

export function createSwatches(colors) {
  const wrapper = createElement('p', 'product-card-swatches');
  colors.forEach((color) => {
    const swatch = createElement('span', 'product-card-swatch', '', { 'aria-hidden': 'true' });
    swatch.style.setProperty('--swatch', color);
    wrapper.append(swatch);
  });
  wrapper.append(createElement('span', 'sr-only', `Available in ${colors.join(', ')}`));
  return wrapper;
}

export function createStock(stock) {
  if (stock <= 0) return createElement('p', 'product-card-stock text-danger', 'Out of stock');
  if (stock <= LOW_STOCK) return createElement('p', 'product-card-stock text-danger', `Only ${stock} left`);
  return createElement('p', 'product-card-stock text-muted', 'In stock');
}

function createWishlist(product) {
  const button = createElement('button', 'product-card-wishlist', '', {
    type: 'button',
    'aria-label': `Save ${product.name} to wishlist`,
  });
  button.innerHTML = HEART;
  const sync = () => button.setAttribute('aria-pressed', String(isInWishlist(product.sku)));
  sync();
  button.addEventListener('click', () => toggleWishlist(product));
  window.addEventListener(WISHLIST_EVENT, sync);
  return button;
}

function createAddToCart(product) {
  const button = createElement('button', 'button accent product-card-add', '', { type: 'button' });
  if (product.stock <= 0) {
    button.disabled = true;
    button.textContent = 'Sold out';
    return button;
  }

  const label = createElement('span', '', 'Add to cart');
  button.append(label, createElement('span', 'sr-only', ` ${product.name}`));

  let timer;
  button.addEventListener('click', () => {
    addToCart(product);
    label.textContent = 'Added';
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Add to cart'; }, 2000);
  });
  return button;
}

export default function createProductCard(product, {
  detailed = false, priority = false, headingLevel = 3,
} = {}) {
  const card = createElement('li', 'product-card');
  card.append(createImage(product, priority));

  const body = createElement('div', 'product-card-body');
  const title = createElement(`h${headingLevel}`, 'product-card-name');
  if (product.link) {
    card.classList.add('has-link');
    const link = createElement('a', '', product.name);
    link.href = product.link;
    title.append(link);
  } else {
    title.textContent = product.name;
  }
  body.append(title);

  if (product.category) body.append(createElement('p', 'product-card-category text-muted', product.category));
  if (detailed && product.rating) body.append(createRating(product));
  body.append(createElement('p', 'product-card-price', formatPrice(product.price)));

  if (detailed) {
    if (product.colors.length) body.append(createSwatches(product.colors));
    body.append(createStock(product.stock), createAddToCart(product));
  }

  card.append(body);
  if (detailed) card.append(createWishlist(product));
  return card;
}

export function createProductSkeleton() {
  const card = createElement('li', 'product-card product-card-skeleton', '', { 'aria-hidden': 'true' });
  const body = createElement('div', 'product-card-body');
  ['long', 'short', 'short'].forEach((size) => body.append(createElement('span', `skeleton-line ${size}`)));
  card.append(createElement('div', 'product-card-image'), body);
  return card;
}
