import createProductCard, { createProductSkeleton } from '../../scripts/components/product-card.js';
import { CATEGORIES_PATH, ROUTES, SORTS } from '../../scripts/constants.js';
import { getCategories, getProducts } from '../../scripts/services/products.js';
import {
  createElement, formatPrice, getPageSize, prefersReducedMotion, slugify,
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

function createFilters(categories, activeLink) {
  const group = createElement('nav', 'product-listing-filters', '', {
    'aria-label': 'Filter by category',
  });

  [{ name: 'All', link: ROUTES.shop }, ...categories].forEach(({ name, link }) => {
    const anchor = createElement('a', 'product-listing-filter', name, { href: link });
    if (link === activeLink) anchor.setAttribute('aria-current', 'page');
    group.append(anchor);
  });

  return group;
}

const FACETS = [
  { key: 'sizes', label: 'Size' },
  { key: 'colors', label: 'Color' },
];

function collectOptions(products, key) {
  const options = new Map();
  products.forEach((product) => {
    product[key].forEach((value) => {
      const id = value.toLowerCase();
      if (!options.has(id)) options.set(id, { id, label: value });
    });
  });
  return [...options.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function createPriceRange(products, selected, onChange) {
  const prices = products.map((product) => product.price);
  const lower = Math.floor(Math.min(...prices) * 100);
  const upper = Math.ceil(Math.max(...prices) * 100);
  const fieldset = createElement('fieldset', 'product-listing-facet product-listing-price');
  fieldset.append(createElement('legend', 'product-listing-facet-legend', 'Price (INR)'));
  const values = createElement('p', 'product-listing-price-values');
  const track = createElement('div', 'product-listing-price-track');
  const inputs = {};
  const labels = {};
  let pendingRender = 0;

  ['min', 'max'].forEach((key) => {
    const input = createElement('input', '', '', {
      type: 'range',
      min: String(lower),
      max: String(upper),
      step: '1',
      value: String(key === 'min' ? lower : upper),
      'aria-label': key === 'min' ? 'Minimum price' : 'Maximum price',
    });
    input.disabled = lower === upper;
    inputs[key] = input;
    labels[key] = createElement('span');
    values.append(labels[key]);
    track.append(input);
  });

  const sync = () => {
    const min = inputs.min.valueAsNumber;
    const max = inputs.max.valueAsNumber;
    const span = upper - lower;
    ['min', 'max'].forEach((key) => {
      const text = formatPrice(inputs[key].valueAsNumber / 100);
      labels[key].textContent = `${key === 'min' ? 'Min' : 'Max'}: ${text}`;
      inputs[key].setAttribute('aria-valuetext', text);
    });
    inputs.min.setAttribute('aria-valuemax', String(max));
    inputs.max.setAttribute('aria-valuemin', String(min));
    track.style.setProperty('--range-min', `${span ? ((min - lower) / span) * 100 : 0}%`);
    track.style.setProperty('--range-max', `${span ? ((max - lower) / span) * 100 : 100}%`);
  };

  Object.entries(inputs).forEach(([key, input]) => {
    input.addEventListener('input', () => {
      const { min, max } = inputs;
      input.value = String(key === 'min'
        ? Math.min(min.valueAsNumber, max.valueAsNumber)
        : Math.max(max.valueAsNumber, min.valueAsNumber));
      selected.price.min = min.valueAsNumber === lower ? null : min.valueAsNumber / 100;
      selected.price.max = max.valueAsNumber === upper ? null : max.valueAsNumber / 100;
      sync();
      if (!pendingRender) {
        pendingRender = requestAnimationFrame(() => {
          pendingRender = 0;
          onChange();
        });
      }
    });
  });

  sync();
  fieldset.append(values, track);
  return {
    fieldset,
    reset: () => {
      cancelAnimationFrame(pendingRender);
      pendingRender = 0;
      selected.price.min = null;
      selected.price.max = null;
      inputs.min.value = String(lower);
      inputs.max.value = String(upper);
      sync();
    },
  };
}

function createFacetPanel(products, selected, onChange) {
  if (!products.length) return null;
  const panel = createElement('details', 'product-listing-facets');
  panel.open = window.matchMedia('(width >= 900px)').matches;
  panel.append(createElement('summary', 'product-listing-facets-title', 'Filters'));
  const clear = createElement('button', 'product-listing-facets-clear', 'Clear filters', { type: 'button' });
  clear.hidden = true;
  panel.append(clear);
  const updateClear = () => {
    clear.hidden = !FACETS.some((facet) => selected[facet.key].size)
      && selected.price.min === null && selected.price.max === null;
  };
  const inputs = [];
  FACETS.forEach(({ key, label }) => {
    const options = collectOptions(products, key);
    if (!options.length) return;

    const fieldset = createElement('fieldset', 'product-listing-facet');
    fieldset.append(createElement('legend', 'product-listing-facet-legend', label));
    const optionsWrapper = createElement('div', 'product-listing-facet-options');
    options.forEach(({ id, label: text }) => {
      const row = createElement('label', 'product-listing-facet-option');
      const input = createElement('input', '', '', { type: 'checkbox', value: id });
      input.addEventListener('change', () => {
        if (input.checked) selected[key].add(id);
        else selected[key].delete(id);
        updateClear();
        onChange();
      });
      inputs.push(input);
      row.append(input, createElement('span', '', text));
      optionsWrapper.append(row);
    });
    fieldset.append(optionsWrapper);
    panel.append(fieldset);
  });

  const priceRange = createPriceRange(products, selected, () => {
    updateClear();
    onChange();
  });
  panel.append(priceRange.fieldset);

  clear.addEventListener('click', () => {
    FACETS.forEach(({ key }) => selected[key].clear());
    inputs.forEach((input) => { input.checked = false; });
    priceRange.reset();
    panel.querySelector('summary').focus();
    clear.hidden = true;
    onChange();
  });

  return panel;
}

export default async function decorate(block) {
  const newArrivals = window.location.pathname.replace(/\/$/, '') === ROUTES.newArrivals;
  const toolbar = createElement('div', 'product-listing-toolbar');
  const { wrapper: sortWrapper, select } = createSort('product-listing-sort');
  select.disabled = true;
  toolbar.append(sortWrapper);

  const list = createElement('ul', 'product-listing-list', '', { id: 'product-listing-list' });
  select.setAttribute('aria-controls', list.id);

  const results = createElement('div', 'product-listing-results');
  results.append(toolbar, list);
  const layout = createElement('div', 'product-listing-layout has-facets');
  // Reserves the filter column so the grid does not shift when filters arrive
  const placeholder = createElement('div', 'product-listing-facets-placeholder', '', { 'aria-hidden': 'true' });
  layout.append(placeholder, results);

  block.setAttribute('aria-busy', 'true');
  block.replaceChildren(layout);
  list.append(...Array.from({ length: getPageSize(list) }, createProductSkeleton));

  let products;
  let categories = [];
  try {
    [products, categories] = await Promise.all([getProducts(), getCategories()]);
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

  // Old /shop?category=slug links now point to the category page
  const legacy = new URLSearchParams(window.location.search).get('category');
  const legacyMatch = legacy && categories.find((item) => item.slug === legacy);
  if (legacyMatch) {
    window.location.replace(legacyMatch.link);
    return;
  }

  const path = window.location.pathname.replace(/\/$/, '');
  const current = path.startsWith(`${CATEGORIES_PATH}/`)
    ? categories.find((item) => item.link === path) : undefined;
  const category = current ? current.slug : '';
  if (!block.closest('main')?.querySelector('h1')) {
    block.prepend(createElement('h1', '', current?.name || 'Shop all'));
  }

  const status = createElement('p', 'product-listing-status text-muted', '', { 'aria-live': 'polite' });
  const more = createElement('button', 'button secondary', 'Load more', {
    type: 'button',
    'aria-controls': list.id,
  });
  const footer = createElement('div', 'product-listing-footer');
  footer.append(status, more);
  results.append(footer);

  const scoped = category
    ? products.filter((product) => slugify(product.category) === category)
    : products;
  const selected = { sizes: new Set(), colors: new Set(), price: { min: null, max: null } };
  const cardCache = new Map();

  let visible = products;
  let shown = 0;

  const showNext = () => {
    const cards = visible
      .slice(shown, shown + getPageSize(list))
      .map((product, index) => {
        if (!cardCache.has(product)) {
          cardCache.set(product, createProductCard(product, {
            detailed: true,
            priority: shown === 0 && index === 0,
            headingLevel: 2,
          }));
        }
        return cardCache.get(product);
      });
    list.append(...cards);
    shown += cards.length;
    status.textContent = `Showing ${shown} of ${visible.length} products`;
    more.hidden = shown >= visible.length;
    return cards;
  };

  const render = () => {
    // OR within a facet, AND across facets
    const filtered = scoped.filter((product) => (
      (selected.price.min === null || product.price >= selected.price.min)
      && (selected.price.max === null || product.price <= selected.price.max)
      && FACETS.every(({ key }) => (
        !selected[key].size
        || product[key].some((value) => selected[key].has(value.toLowerCase()))
      ))
    ));
    const { compare } = SORTS[select.value];
    visible = compare ? [...filtered].sort(compare) : filtered;
    shown = 0;
    list.replaceChildren();
    if (!visible.length) {
      status.textContent = 'No products match the selected filters.';
      more.hidden = true;
      return;
    }
    showNext();
  };

  const facets = createFacetPanel(scoped, selected, render);
  if (facets) placeholder.replaceWith(facets);
  else {
    placeholder.remove();
    layout.classList.remove('has-facets');
  }

  if (!newArrivals && categories.length) {
    toolbar.prepend(createFilters(categories, current ? current.link : ROUTES.shop));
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
