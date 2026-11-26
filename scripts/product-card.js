import { createOptimizedPicture } from './aem.js';
import { addToCart } from './cart.js';
import { formatPrice } from './products.js';
import { isInWishlist, toggleWishlist, WISHLIST_EVENT } from './wishlist.js';

const LOW_STOCK = 5;
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4 6.3 4c2.2 0 3.6 1.2 4.4 2.4h2.6C14.1 5.2 15.5 4 17.7 4c4 0 5.9 4.4 4.3 7.7C19.5 16.4 12 21 12 21z"/></svg>';

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createImage(product) {
  const wrapper = element('div', 'product-card-image');
  if (product.image) {
    // the name link labels the card, so the image only needs a short description
    const picture = createOptimizedPicture(product.image, product.alt, false, [{ width: '750' }]);
    const img = picture.querySelector('img');
    // a missing image leaves the sand-colored placeholder instead of a broken icon
    img.addEventListener('error', () => picture.remove(), { once: true });
    // fade the image in over the placeholder instead of popping in
    img.addEventListener('load', () => wrapper.classList.add('is-loaded'), { once: true });
    wrapper.append(picture);
  }
  if (product.isNew) wrapper.append(element('span', 'badge product-card-badge', 'New'));
  return wrapper;
}

function createRating({ rating, reviews }) {
  const wrapper = element('p', 'product-card-rating');
  const stars = element('span', 'product-card-stars');
  stars.setAttribute('aria-hidden', 'true');
  stars.style.setProperty('--rating', Math.min(Math.max(rating, 0), 5));
  const count = element('span', 'text-muted', `(${reviews})`);
  count.setAttribute('aria-hidden', 'true');
  const label = element('span', 'sr-only', `Rated ${rating} out of 5 from ${reviews} reviews`);
  wrapper.append(stars, count, label);
  return wrapper;
}

function createSwatches(colors) {
  const wrapper = element('p', 'product-card-swatches');
  colors.forEach((color) => {
    const swatch = element('span', 'product-card-swatch');
    swatch.setAttribute('aria-hidden', 'true');
    swatch.style.setProperty('--swatch', color);
    wrapper.append(swatch);
  });
  wrapper.append(element('span', 'sr-only', `Available in ${colors.join(', ')}`));
  return wrapper;
}

function createStock(stock) {
  if (stock <= 0) return element('p', 'product-card-stock text-danger', 'Out of stock');
  if (stock <= LOW_STOCK) return element('p', 'product-card-stock text-danger', `Only ${stock} left`);
  return element('p', 'product-card-stock text-muted', 'In stock');
}

function createWishlist(product) {
  const button = element('button', 'product-card-wishlist');
  button.type = 'button';
  button.setAttribute('aria-label', `Save ${product.name} to wishlist`);
  button.innerHTML = HEART;
  const sync = () => button.setAttribute('aria-pressed', String(isInWishlist(product.sku)));
  sync();
  button.addEventListener('click', () => toggleWishlist(product));
  // the same product can appear in several blocks or tabs, so every card follows the store
  window.addEventListener(WISHLIST_EVENT, sync);
  return button;
}

function createAddToCart(product) {
  const button = element('button', 'button accent product-card-add');
  button.type = 'button';
  if (product.stock <= 0) {
    button.disabled = true;
    button.textContent = 'Sold out';
    return button;
  }
  const label = element('span', '', 'Add to cart');
  // the product name keeps each button unique for screen reader users
  button.append(label, element('span', 'sr-only', ` ${product.name}`));
  let timer;
  button.addEventListener('click', () => {
    addToCart(product);
    label.textContent = 'Added';
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = 'Add to cart'; }, 2000);
  });
  return button;
}

/**
 * Builds a product card list item. Shared by product carousels and grids.
 * @param {object} product Normalized product from scripts/products.js
 * @param {object} [options]
 * @param {boolean} [options.detailed] Adds rating, colors, stock, wishlist and add to cart
 * @returns {HTMLLIElement} The card
 */
export default function createProductCard(product, { detailed = false } = {}) {
  const card = element('li', 'product-card');
  card.append(createImage(product));

  const body = element('div', 'product-card-body');
  const title = element('h3', 'product-card-name');
  if (product.link) {
    card.classList.add('has-link');
    const link = element('a', '', product.name);
    link.href = product.link;
    title.append(link);
  } else {
    title.textContent = product.name;
  }
  body.append(title);

  if (product.category) body.append(element('p', 'product-card-category text-muted', product.category));
  if (detailed && product.rating) body.append(createRating(product));
  body.append(element('p', 'product-card-price', formatPrice(product.price)));

  if (detailed) {
    if (product.colors.length) body.append(createSwatches(product.colors));
    body.append(createStock(product.stock), createAddToCart(product));
  }

  card.append(body);
  // after the body so the tab order is name, add to cart, wishlist
  if (detailed) card.append(createWishlist(product));
  return card;
}

/**
 * Builds a placeholder card shown while products load. Hidden from assistive tech;
 * the container should carry aria-busy instead.
 * @returns {HTMLLIElement} The skeleton card
 */
export function createProductSkeleton() {
  const card = element('li', 'product-card product-card-skeleton');
  card.setAttribute('aria-hidden', 'true');
  card.append(element('div', 'product-card-image'));
  const body = element('div', 'product-card-body');
  ['long', 'short', 'short'].forEach((size) => body.append(element('span', `skeleton-line ${size}`)));
  card.append(body);
  return card;
}
