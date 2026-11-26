import { getProducts } from '../../scripts/products.js';
import createProductCard, { createProductSkeleton } from '../../scripts/product-card.js';

const ROWS = 3;
const FALLBACK_COLUMNS = 4;
const SORTS = {
  featured: { label: 'Featured' },
  'price-asc': { label: 'Price: low to high', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high to low', compare: (a, b) => b.price - a.price },
  rating: { label: 'Top rated', compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
};
let instance = 0;

function element(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * Reads the column count from CSS so each page fills exactly three rows,
 * whatever the viewport.
 * @param {Element} list The grid
 * @returns {number} Products per page
 */
function getPageSize(list) {
  const columns = parseInt(getComputedStyle(list).getPropertyValue('--columns'), 10);
  return (columns || FALLBACK_COLUMNS) * ROWS;
}

function createSort(id) {
  const wrapper = element('div', 'best-sellers-sort');
  const label = element('label', '', 'Sort by');
  label.htmlFor = id;
  const select = element('select');
  select.id = id;
  Object.entries(SORTS).forEach(([value, { label: text }]) => {
    const option = element('option', '', text);
    option.value = value;
    select.append(option);
  });
  wrapper.append(label, select);
  return { wrapper, select };
}

/**
 * Category filters as toggle buttons. They filter the same list, so a button
 * group with aria-pressed fits better than tabs.
 */
function createFilters(categories, listId, onChange) {
  const group = element('div', 'best-sellers-filters');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Filter by category');
  ['All', ...categories].forEach((name, index) => {
    const button = element('button', 'best-sellers-filter', name);
    button.type = 'button';
    button.dataset.category = index ? name : '';
    button.setAttribute('aria-pressed', String(!index));
    button.setAttribute('aria-controls', listId);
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

/**
 * Decorates the best sellers block: a grid of products marked bestseller=true
 * in the products sheet, with category filters, sorting and "Load more".
 * Authors only add the block.
 * @param {Element} block The best sellers block element
 */
export default async function decorate(block) {
  instance += 1;
  const id = `best-sellers-${instance}`;

  const toolbar = element('div', 'best-sellers-toolbar');
  const { wrapper: sortWrapper, select } = createSort(`${id}-sort`);
  select.disabled = true;
  toolbar.append(sortWrapper);

  const list = element('ul', 'best-sellers-list');
  list.id = `${id}-list`;
  select.setAttribute('aria-controls', list.id);

  // skeleton cards hold the space while the sheet loads, so the page does not jump
  block.setAttribute('aria-busy', 'true');
  block.replaceChildren(toolbar, list);
  list.append(...Array.from({ length: getPageSize(list) }, () => createProductSkeleton()));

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

  const footer = element('div', 'best-sellers-footer');
  const status = element('p', 'best-sellers-status text-muted');
  const more = element('button', 'button secondary', 'Load more');
  more.type = 'button';
  more.setAttribute('aria-controls', list.id);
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
  // announce later updates only, not the initial render
  status.setAttribute('aria-live', 'polite');

  more.addEventListener('click', () => {
    const [first] = showNext();
    if (!first) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    // keep keyboard users on the first new product without a second, jumpy scroll
    first.querySelector('a, button:not(:disabled)')?.focus({ preventScroll: true });
  });
}
