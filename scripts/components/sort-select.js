import { loadCSS } from '../aem.js';
import { SORTS } from '../constants.js';
import { createElement } from '../utils.js';

await loadCSS(`${window.hlx.codeBasePath}/styles/sort-select.css`);

export default function createSortSelect(id) {
  const label = createElement('label', '', 'Sort by');
  label.htmlFor = id;

  const select = createElement('select', '', '', { id });
  Object.entries(SORTS).forEach(([value, { label: text }]) => {
    const option = createElement('option', '', text);
    option.value = value;
    select.append(option);
  });

  const wrapper = createElement('div', 'sort-select');
  wrapper.append(label, select);
  return { wrapper, select };
}
