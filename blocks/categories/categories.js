import { createOptimizedPicture } from '../../scripts/aem.js';
import { getCategories } from '../../scripts/products.js';
import initCarousel from '../../scripts/carousel.js';

function createCard({
  name, image, link, count,
}) {
  const item = document.createElement('li');
  item.className = 'categories-card has-link';

  // the name already describes the card, so the image is decorative
  const picture = document.createElement('div');
  picture.className = 'categories-card-image';
  if (image) {
    const optimized = createOptimizedPicture(image, '', false, [{ width: '750' }]);
    // a missing image leaves the sand-colored placeholder instead of a broken icon
    optimized.querySelector('img').addEventListener('error', () => optimized.remove());
    picture.append(optimized);
  }

  const label = document.createElement('p');
  label.className = 'categories-card-name';
  const anchor = document.createElement('a');
  anchor.href = link;
  anchor.textContent = name;
  // part of the link text, so screen readers read "Plants, 12 products" together
  const total = document.createElement('span');
  total.className = 'categories-card-count';
  total.textContent = ` ${count} ${count === 1 ? 'product' : 'products'}`;
  anchor.append(total);
  label.append(anchor);

  item.append(picture, label);
  return item;
}

/**
 * Decorates the categories block. Categories are derived from the products data,
 * so authors only add the block, with no rows.
 * @param {Element} block The categories block element
 */
export default async function decorate(block) {
  let categories;
  try {
    categories = await getCategories();
  } catch (e) {
    categories = [];
  }

  if (!categories.length) {
    block.remove();
    return;
  }

  const list = document.createElement('ul');
  list.append(...categories.map(createCard));
  block.replaceChildren(list);
  initCarousel(block, list, 'categories');
}
