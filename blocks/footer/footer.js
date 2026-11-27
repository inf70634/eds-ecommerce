import { getMetadata } from '../../scripts/aem.js';
import { ROUTES, SITE_NAME } from '../../scripts/constants.js';
import { createElement } from '../../scripts/utils.js';
import { loadFragment } from '../fragment/fragment.js';

export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : ROUTES.footer;
  const fragment = await loadFragment(footerPath);
  if (!fragment) {
    block.replaceChildren(createElement('p', 'footer-error', 'Footer content could not be loaded.', {
      role: 'alert',
    }));
    return;
  }

  const content = createElement('div', 'footer-content');
  const top = createElement('div', 'footer-top');
  [...fragment.children].forEach((section, index) => {
    section.classList.add(index === 0 ? 'footer-brand' : 'footer-links');
    if (index > 0) {
      const heading = section.querySelector('h2, h3');
      section.setAttribute('role', 'navigation');
      section.setAttribute('aria-label', heading?.textContent.trim() || `Footer links ${index}`);
    }
    top.append(section);
  });
  top.querySelectorAll('a.button').forEach((link) => {
    link.classList.remove('button', 'primary', 'secondary', 'accent');
    link.closest('.button-wrapper')?.classList.remove('button-wrapper');
  });

  const bottom = createElement('div', 'footer-bottom');
  bottom.append(createElement('p', '', `\u00a9 ${new Date().getFullYear()} ${SITE_NAME}`));
  content.append(top, bottom);
  block.replaceChildren(content);
}
