import createProductCard from '../../scripts/components/product-card.js';
import searchSite from '../../scripts/services/search.js';
import { createElement, getPageSize } from '../../scripts/utils.js';

function createResults(label, result, createCard, className) {
  const section = createElement('section', 'search-result-section');
  section.append(createElement('h2', '', result.error ? label : `${label} (${result.items.length})`));
  if (result.error) {
    section.append(createElement('p', 'search-error', result.error, { role: 'alert' }));
    return section;
  }
  if (!result.items.length) {
    section.append(createElement('p', 'text-muted', `No matching ${label.toLowerCase()}.`));
    return section;
  }

  const list = createElement('ul', `search-list ${className}`);
  const more = createElement('button', 'button secondary search-more', 'Load more', { type: 'button' });
  const count = createElement('p', 'search-count text-muted', '', { 'aria-live': 'polite' });
  section.append(list, count, more);
  let shown = 0;
  const showNext = () => {
    const cards = result.items.slice(shown, shown + getPageSize(list)).map(createCard);
    list.append(...cards);
    shown += cards.length;
    count.textContent = `Showing ${shown} of ${result.items.length}`;
    more.hidden = shown >= result.items.length;
    return cards;
  };
  showNext();
  more.addEventListener('click', () => {
    const [first] = showNext();
    first?.querySelector('a')?.focus();
  });
  return section;
}

export default function decorate(block) {
  const form = createElement('form', 'search-form', '', { role: 'search' });
  const label = createElement('label', '', 'Find your next plant');
  const input = createElement('input', '', '', {
    type: 'search',
    name: 'q',
    placeholder: 'Try Monstera or a SKU',
    maxlength: '100',
    autocomplete: 'off',
    'aria-label': 'Search products',
  });
  label.append(input);
  const submit = createElement('button', 'button accent', 'Search', { type: 'submit' });
  form.append(label, submit);
  const status = createElement('p', 'search-status text-muted', '', {
    role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true',
  });
  const results = createElement('div', 'search-results');
  block.replaceChildren(form, status, results);

  let requestId = 0;
  const runSearch = async (query) => {
    requestId += 1;
    const currentRequest = requestId;
    results.replaceChildren();
    if (!query) {
      results.removeAttribute('aria-busy');
      status.textContent = 'Enter a product name or SKU to get started.';
      return;
    }
    results.setAttribute('aria-busy', 'true');
    status.textContent = `Searching for "${query}"...`;
    try {
      const data = await searchSite(query);
      if (currentRequest !== requestId) return;
      results.append(
        createResults('Products', data.products, (product) => createProductCard(product), 'search-products'),
      );
      const count = data.products.items.length;
      status.textContent = data.products.error
        ? `Products could not be loaded for "${query}".`
        : `${count} ${count === 1 ? 'result' : 'results'} for "${query}".`;
    } catch (error) {
      if (currentRequest !== requestId) return;
      status.textContent = 'Search could not be completed. Please try again.';
      results.append(createElement('p', 'search-error', error.message, { role: 'alert' }));
    } finally {
      if (currentRequest === requestId) results.removeAttribute('aria-busy');
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const query = input.value.trim();
    const url = new URL(window.location.href);
    if (query) url.searchParams.set('q', query);
    else url.searchParams.delete('q');
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    runSearch(query);
  });

  const readQuery = () => {
    input.value = new URLSearchParams(window.location.search).get('q') || '';
    runSearch(input.value.trim());
  };
  window.addEventListener('popstate', readQuery);
  readQuery();
}
