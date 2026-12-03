import initCarousel from '../../scripts/components/carousel.js';
import { getCategories } from '../../scripts/services/products.js';
import { appendImage, createElement } from '../../scripts/utils.js';

function createCard({
  name, image, link, count,
}) {
  const item = createElement('li', 'categories-card has-link');

  const picture = createElement('div', 'categories-card-image');
  if (image) {
    appendImage(picture, image, '', 750, {
      sizes: '(min-width: 900px) 24vw, (min-width: 600px) 33vw, 70vw',
    });
  }

  const anchor = createElement('a', '', name);
  anchor.href = link;
  const label = createElement('p', 'categories-card-name');
  label.append(
    anchor,
    createElement(
      'span',
      'categories-card-count',
      `${count} ${count === 1 ? 'product' : 'products'}`,
    ),
  );

  item.append(picture, label);
  return item;
}
// Creates a card element for a category with its image, name, and product count
export default async function decorate(block) {
  let categories;
  try {
    categories = await getCategories();
  } catch (e) {
    block.replaceChildren(
      createElement(
        'p',
        'text-muted',
        'Categories could not be loaded. Please refresh to try again.',
        { role: 'alert' },
      ),
    );
    return;
  }

  if (!categories.length) {
    block.remove();
    return;
  }

  const list = createElement('ul');
  list.append(...categories.map(createCard));
  block.replaceChildren(list);
  initCarousel(block, list, 'Categories');
}
