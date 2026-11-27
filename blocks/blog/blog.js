import getArticles from '../../scripts/services/articles.js';
import { createElement, getPageSize, prefersReducedMotion } from '../../scripts/utils.js';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
let instance = 0;

function createArticleCard(article) {
  const card = createElement('li', 'blog-card');
  const meta = createElement('div', 'blog-meta');
  meta.append(createElement('span', 'blog-source', article.source));
  if (article.date) {
    const date = dateFormat.format(new Date(`${article.date}T00:00:00Z`));
    meta.append(createElement('time', 'text-muted', `Added ${date}`, { datetime: article.date }));
  }
  const title = createElement('h2', 'blog-title', article.title);
  card.append(meta, title);
  if (article.description) {
    card.append(createElement('p', 'blog-description text-muted', article.description));
  }
  const link = createElement('a', 'blog-read', `Read on ${article.source}`, {
    href: article.url,
    target: '_blank',
    rel: 'noopener noreferrer',
  });
  link.append(createElement('span', 'sr-only', `: ${article.title} (opens in a new tab)`));
  card.append(link);
  return card;
}

export default async function decorate(block) {
  instance += 1;
  const id = `blog-list-${instance}`;
  block.setAttribute('aria-busy', 'true');
  block.replaceChildren(createElement('p', 'text-muted', 'Loading plant journal...', {
    role: 'status',
  }));
  let articles;
  try {
    articles = await getArticles();
  } catch (error) {
    const reload = createElement('button', 'button secondary', 'Reload journal', { type: 'button' });
    reload.addEventListener('click', () => window.location.reload());
    block.replaceChildren(createElement('p', 'blog-error', error.message, { role: 'alert' }), reload);
    block.removeAttribute('aria-busy');
    return;
  }
  block.removeAttribute('aria-busy');
  if (!articles.length) {
    block.replaceChildren(createElement('p', 'text-muted', 'No articles yet. Selected plant-care reads will appear here.'));
    return;
  }

  const notice = createElement(
    'p',
    'blog-notice text-muted',
    'Handpicked plant-care reads. Article links open the original website in a new tab.',
  );
  const list = createElement('ul', 'blog-list', '', { id });
  const status = createElement('p', 'blog-status text-muted', '', { 'aria-live': 'polite' });
  const more = createElement('button', 'button secondary blog-more', 'Load more', {
    type: 'button', 'aria-controls': id,
  });
  const footer = createElement('div', 'blog-footer');
  footer.append(status, more);
  block.replaceChildren(notice, list, footer);
  let shown = 0;
  const showNext = () => {
    const cards = articles.slice(shown, shown + getPageSize(list)).map(createArticleCard);
    list.append(...cards);
    shown += cards.length;
    status.textContent = `Showing ${shown} of ${articles.length} curated articles`;
    more.hidden = shown >= articles.length;
    return cards;
  };
  showNext();
  more.addEventListener('click', () => {
    const [first] = showNext();
    if (!first) return;
    first.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    first.querySelector('a').focus({ preventScroll: true });
  });
}
