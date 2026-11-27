import createProductCard, { createProductSkeleton } from '../../scripts/components/product-card.js';
import { getProducts } from '../../scripts/services/products.js';
import { createElement, prefersReducedMotion } from '../../scripts/utils.js';

const ROWS = 3;
const FALLBACK_COLUMNS = 4;
const SORTS = {
  featured: { label: 'Featured' },
  'price-asc': { label: 'Price: low to high', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high to low', compare: (a, b) => b.price - a.price },
  rating: { label: 'Top rated', compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
};
let instance = 0;

function getPageSize(list) {
  const columns = parseInt(getComputedStyle(list).getPropertyValue('--columns'), 10);
  return (columns || FALLBACK_COLUMNS) * ROWS;
}

function createSort(id) {
  const label = createElement('label', '', 'Sort by');
  label.htmlFor = id;

  const select = createElement('select', '', '', { id });
  Object.entries(SORTS).forEach(([value, { label: text }]) => {
    const option = createElement('option', '', text);
    option.value = value;
    select.append(option);
  });

  const wrapper = createElement('div', 'best-sellers-sort');
  wrapper.append(label, select);
  return { wrapper, select };
}

function createFilters(categories, listId, onChange) {
  const group = createElement('div', 'best-sellers-filters', '', {
    role: 'group',
    'aria-label': 'Filter by category',
  });

  ['All', ...categories].forEach((name, index) => {
    const button = createElement('button', 'best-sellers-filter', name, {
      type: 'button',
      'aria-pressed': String(!index),
      'aria-controls': listId,
    });
    button.dataset.category = index ? name : '';
    group.append(button);
  });

  group.addEventListener('click', (e) => {
    const button = e.target.closest('.best-sellers-filter');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    group.querySelectorAll('.best-sellers-filter').forEach((filter) => {
      filter.setAttribute('aria-pressed', String(filter === button));
    });
    onChange(button.dataset.category);
  });

  return group;
}

export default async function decorate(block) {
  instance += 1;
  const id = `best-sellers-${instance}`;

  const { wrapper: sortWrapper, select } = createSort(`${id}-sort`);
  select.disabled = true;
  const toolbar = createElement('div', 'best-sellers-toolbar');
  toolbar.append(sortWrapper);

  const list = createElement('ul', 'best-sellers-list', '', { id: `${id}-list` });
  select.setAttribute('aria-controls', list.id);

  block.setAttribute('aria-busy', 'true');
  block.replaceChildren(toolbar, list);
  list.append(...Array.from({ length: getPageSize(list) }, createProductSkeleton));

  let products;
  try {
    products = (await getProducts()).filter((product) => product.bestseller);
  } catch (e) {
    products = [];
  }
  block.removeAttribute('aria-busy');

  if (!products.length) {
    block.remove();
    return;
  }

  const status = createElement('p', 'best-sellers-status text-muted');
  const more = createElement('button', 'button secondary', 'Load more', {
    type: 'button',
    'aria-controls': list.id,
  });
  const footer = createElement('div', 'best-sellers-footer');
  footer.append(status, more);
  block.append(footer);

  let category = '';
  let visible = products;
  let shown = 0;

  const showNext = () => {
    const cards = visible
      .slice(shown, shown + getPageSize(list))
      .map((product) => createProductCard(product, { detailed: true }));
    list.append(...cards);
    shown += cards.length;
    status.textContent = `Showing ${shown} of ${visible.length} products`;
    more.hidden = shown >= visible.length;
    return cards;
  };

  const render = () => {
    const filtered = category
      ? products.filter((product) => product.category === category)
      : products;
    const { compare } = SORTS[select.value];
    visible = compare ? [...filtered].sort(compare) : filtered;
    shown = 0;
    list.replaceChildren();
    showNext();
  };

  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))];
  if (categories.length > 1) {
    toolbar.prepend(createFilters(categories, list.id, (value) => {
      category = value;
      render();
    }));
  }

  select.disabled = false;
  select.addEventListener('change', render);
  render();
  status.setAttribute('aria-live', 'polite');

  more.addEventListener('click', () => {
    const [first] = showNext();
    if (!first) return;
    first.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    first.querySelector('a, button:not(:disabled)')?.focus({ preventScroll: true });
  });
}
