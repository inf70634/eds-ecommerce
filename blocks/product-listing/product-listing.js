import createProductCard, { createProductSkeleton } from '../../scripts/components/product-card.js';
import {
  CATEGORIES_PATH, LOCATION_EVENT, ROUTES, SORTS,
} from '../../scripts/constants.js';
import { getProducts } from '../../scripts/services/products.js';
import {
  createElement, getPageSize, prefersReducedMotion, slugify,
} from '../../scripts/utils.js';

function createSort(id) {
  const label = createElement('label', '', 'Sort by');
  label.htmlFor = id;

  const select = createElement('select', '', '', { id });
  Object.entries(SORTS).forEach(([value, { label: text }]) => {
    const option = createElement('option', '', text);
    option.value = value;
    select.append(option);
  });

  const wrapper = createElement('div', 'product-listing-sort');
  wrapper.append(label, select);
  return { wrapper, select };
}

function createFilters(categories, active, listId, onChange) {
  const group = createElement('div', 'product-listing-filters', '', {
    role: 'group',
    'aria-label': 'Filter by category',
  });

  [{ name: 'All', slug: '' }, ...categories].forEach(({ name, slug }) => {
    const button = createElement('button', 'product-listing-filter', name, {
      type: 'button',
      'aria-pressed': String(slug === active),
      'aria-controls': listId,
    });
    button.dataset.slug = slug;
    group.append(button);
  });

  group.addEventListener('click', (e) => {
    const button = e.target.closest('.product-listing-filter');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    group.querySelectorAll('.product-listing-filter').forEach((filter) => {
      filter.setAttribute('aria-pressed', String(filter === button));
    });
    onChange(button.dataset.slug);
  });

  return group;
}

function updateUrl(slug) {
  const url = new URL(window.location.href);
  if (slug) url.searchParams.set('category', slug);
  else url.searchParams.delete('category');
  window.history.replaceState(null, '', url);
  window.dispatchEvent(new Event(LOCATION_EVENT));
}

export default async function decorate(block) {
  const newArrivals = window.location.pathname.replace(/\/$/, '') === ROUTES.newArrivals;
  const toolbar = createElement('div', 'product-listing-toolbar');
  const { wrapper: sortWrapper, select } = createSort('product-listing-sort');
  select.disabled = true;
  toolbar.append(sortWrapper);

  const list = createElement('ul', 'product-listing-list', '', { id: 'product-listing-list' });
  select.setAttribute('aria-controls', list.id);

  block.setAttribute('aria-busy', 'true');
  block.replaceChildren(toolbar, list);
  list.append(...Array.from({ length: getPageSize(list) }, createProductSkeleton));

  let products;
  try {
    products = await getProducts();
    if (newArrivals) products = products.filter((product) => product.isNew);
  } catch (error) {
    block.removeAttribute('aria-busy');
    block.replaceChildren(createElement(
      'p',
      'product-listing-empty text-muted',
      'Products could not be loaded. Please refresh to try again.',
      { role: 'alert' },
    ));
    return;
  }
  block.removeAttribute('aria-busy');

  if (!products.length) {
    block.replaceChildren(createElement(
      'p',
      'product-listing-empty text-muted',
      newArrivals ? 'No new arrivals available right now.' : 'No products available right now.',
    ));
    return;
  }

  const categories = [...new Set(products.map((product) => product.category).filter(Boolean))]
    .sort()
    .map((name) => ({ name, slug: slugify(name) }));

  const requested = new URLSearchParams(window.location.search).get('category')
    || (window.location.pathname.startsWith(`${CATEGORIES_PATH}/`)
      ? window.location.pathname.split('/').filter(Boolean).pop() : '');
  let category = categories.some(({ slug }) => slug === requested) ? requested : '';

  const status = createElement('p', 'product-listing-status text-muted', '', { 'aria-live': 'polite' });
  const more = createElement('button', 'button secondary', 'Load more', {
    type: 'button',
    'aria-controls': list.id,
  });
  const footer = createElement('div', 'product-listing-footer');
  footer.append(status, more);
  block.append(footer);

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
      ? products.filter((product) => slugify(product.category) === category)
      : products;
    const { compare } = SORTS[select.value];
    visible = compare ? [...filtered].sort(compare) : filtered;
    shown = 0;
    list.replaceChildren();
    showNext();
  };

  if (categories.length > 1) {
    toolbar.prepend(createFilters(categories, category, list.id, (slug) => {
      category = slug;
      updateUrl(slug);
      render();
    }));
  }

  select.disabled = false;
  select.addEventListener('change', render);
  render();

  more.addEventListener('click', () => {
    const [first] = showNext();
    if (!first) return;
    first.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    first.querySelector('a, button:not(:disabled)')?.focus({ preventScroll: true });
  });
}
