import initCarousel from '../../scripts/components/carousel.js';
import { getCategories } from '../../scripts/services/products.js';
import { appendImage, createElement } from '../../scripts/utils.js';

function createCard({
  name, image, link, count,
}) {
  const item = createElement('li', 'categories-card has-link');

  const picture = createElement('div', 'categories-card-image');
  if (image) appendImage(picture, image);

  const anchor = createElement('a', '', name);
  anchor.href = link;
  anchor.append(createElement('span', 'categories-card-count', ` ${count} ${count === 1 ? 'product' : 'products'}`));
  const label = createElement('p', 'categories-card-name');
  label.append(anchor);

  item.append(picture, label);
  return item;
}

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

  const list = createElement('ul');
  list.append(...categories.map(createCard));
  block.replaceChildren(list);
  initCarousel(block, list, 'categories');
}
