import { getMetadata } from '../../scripts/aem.js';
import {
  CART_EVENT, LOCATION_EVENT, ROUTES, SITE_NAME, WISHLIST_EVENT,
} from '../../scripts/constants.js';
import { getCartCount } from '../../scripts/services/cart.js';
import { getWishlist } from '../../scripts/services/wishlist.js';
import { createElement } from '../../scripts/utils.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(min-width: 900px)');

function toggleAllNavSections(sections, expanded = false) {
  if (!sections) return;
  sections.querySelectorAll('.nav-drop > button').forEach((button) => {
    button.setAttribute('aria-expanded', expanded);
  });
}

function toggleMenu(nav, navSections, forceExpanded = null) {
  const expanded = forceExpanded !== null ? !forceExpanded : nav.getAttribute('aria-expanded') === 'true';
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = (expanded || isDesktop.matches) ? '' : 'hidden';
  if (isDesktop.matches) nav.removeAttribute('aria-expanded');
  else nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  toggleAllNavSections(navSections, expanded || isDesktop.matches ? 'false' : 'true');
  button.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
}

function closeOnEscape(e) {
  if (e.code !== 'Escape') return;
  const nav = document.getElementById('nav');
  const navSections = nav?.querySelector('.nav-sections');
  if (!navSections) return;

  const expandedSection = navSections.querySelector('[aria-expanded="true"]');
  if (expandedSection && isDesktop.matches) {
    toggleAllNavSections(navSections);
    expandedSection.focus();
  } else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') {
    toggleMenu(nav, navSections);
    nav.querySelector('button').focus();
  }
}

function closeOnFocusLost(e) {
  const nav = e.currentTarget;
  if (nav.contains(e.relatedTarget)) return;

  const navSections = nav.querySelector('.nav-sections');
  if (!navSections) return;

  if (isDesktop.matches) toggleAllNavSections(navSections, false);
  else toggleMenu(nav, navSections, false);
}

function addCountBadge(host, getCount, eventName, label) {
  host.classList.add('nav-badge-host');
  const badge = createElement('span', 'nav-badge', '', { 'aria-hidden': 'true' });
  host.append(badge);

  const update = () => {
    const count = getCount();
    badge.textContent = count > 99 ? '99+' : count;
    badge.hidden = !count;
    if (host.matches('a, button')) {
      host.setAttribute('aria-label', count ? `${label}, ${count} ${count === 1 ? 'item' : 'items'}` : label);
    }
  };

  update();
  window.addEventListener(eventName, update);
}

function setupBrand(nav) {
  const brand = nav.querySelector('.nav-brand');
  if (!brand) return;

  let link = brand.querySelector('a');
  if (!link) {
    const content = brand.querySelector('p') || brand.querySelector('.default-content-wrapper') || brand;
    link = createElement('a');
    link.append(...content.childNodes);
    content.append(link);
  }
  link.href = ROUTES.home;
  link.removeAttribute('target');
  link.setAttribute('aria-label', `${SITE_NAME} home`);
  link.classList.remove('button', 'primary', 'secondary', 'accent');
  link.closest('.button-container, .button-wrapper')
    ?.classList.remove('button-container', 'button-wrapper');
}

function setupCart(nav) {
  const icon = nav.querySelector('.nav-tools .icon-cart');
  if (!icon) return;

  const link = createElement('a', 'nav-cart', '', { href: ROUTES.cart, 'aria-haspopup': 'dialog' });
  (icon.closest('a') || icon).replaceWith(link);
  link.append(icon);
  addCountBadge(link, getCartCount, CART_EVENT, 'Cart');

  link.addEventListener('click', async (e) => {
    e.preventDefault();
    const { default: openCartDrawer } = await import('../../scripts/components/cart-drawer.js');
    openCartDrawer(link);
  });
}

function setupAccount(nav) {
  const icon = nav.querySelector('.nav-tools .icon-user');
  if (!icon) return;

  const existing = icon.closest('a');
  if (existing) {
    existing.href = ROUTES.account;
    return;
  }
  const link = createElement('a', '', '', { href: ROUTES.account, 'aria-label': 'Account' });
  icon.replaceWith(link);
  link.append(icon);
}

function setupSearch(nav) {
  const icon = nav.querySelector('.nav-tools .icon-search');
  if (!icon) return;

  const button = createElement('button', 'nav-search', '', {
    type: 'button',
    'aria-label': `Search ${SITE_NAME}`,
    'aria-expanded': 'false',
    'aria-controls': 'nav-search-panel',
  });
  (icon.closest('a, button') || icon).replaceWith(button);
  button.append(icon);

  const form = createElement('form', 'nav-search-panel', '', {
    id: 'nav-search-panel',
    role: 'search',
    action: ROUTES.search,
    method: 'get',
    'aria-label': `Search ${SITE_NAME}`,
    'aria-hidden': 'true',
  });
  form.inert = true;
  const label = createElement('label', '', `Search ${SITE_NAME}`, { for: 'nav-search-input' });
  const input = createElement('input', '', '', {
    id: 'nav-search-input',
    type: 'search',
    name: 'q',
    placeholder: 'Product, category or SKU',
    maxlength: '100',
    required: '',
  });
  input.value = new URLSearchParams(window.location.search).get('q') || '';
  const submit = createElement('button', 'button primary', 'Search', { type: 'submit' });
  const close = createElement('button', 'nav-search-close', '', {
    type: 'button', 'aria-label': 'Close search',
  });
  close.innerHTML = '<span aria-hidden="true">&times;</span>';
  form.append(label, input, submit, close);
  nav.append(form);

  const setOpen = (open, restoreFocus = false) => {
    if (open) {
      if (nav.getAttribute('aria-expanded') === 'true') {
        toggleMenu(nav, nav.querySelector('.nav-sections'), false);
      }
      toggleAllNavSections(nav.querySelector('.nav-sections'));
    }
    button.setAttribute('aria-expanded', String(open));
    form.setAttribute('aria-hidden', String(!open));
    form.inert = !open;
    form.classList.toggle('is-open', open);
    if (open) input.focus({ preventScroll: true });
    else if (restoreFocus) button.focus({ preventScroll: true });
  };

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  close.addEventListener('click', () => setOpen(false, true));
  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false, true);
  });
  document.addEventListener('pointerdown', (event) => {
    if (button.getAttribute('aria-expanded') === 'true'
      && !form.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget) && !button.contains(event.relatedTarget)) {
      setOpen(false);
    }
  });
  input.addEventListener('input', () => input.setCustomValidity(''));
  form.addEventListener('submit', (event) => {
    input.value = input.value.trim();
    if (!input.value) {
      event.preventDefault();
      input.setCustomValidity('Enter a product name, category or SKU.');
      input.reportValidity();
    }
  });
}

function setupWishlist(nav) {
  const icon = nav.querySelector('.nav-tools .icon-heart');
  if (!icon) return;

  const link = icon.closest('a') || createElement('a');
  link.href = `${ROUTES.account}#wishlist`;
  link.classList.add('nav-wishlist');
  if (!link.contains(icon)) {
    icon.replaceWith(link);
    link.append(icon);
  }
  addCountBadge(link, () => getWishlist().length, WISHLIST_EVENT, 'Wishlist');
}

function setupAnnouncement(nav) {
  const announcement = nav.querySelector('.nav-announcement');
  if (!announcement) return null;

  const close = createElement('button', 'nav-announcement-close', '', {
    type: 'button',
    'aria-label': 'Close announcement',
  });
  close.innerHTML = '<span aria-hidden="true">&times;</span>';
  close.addEventListener('click', () => {
    announcement.closest('header').style.minHeight = 'var(--nav-height)';
    announcement.remove();
  });
  announcement.append(close);
  return announcement;
}

function setupDropdowns(navSections) {
  if (!navSections) return;

  navSections.querySelectorAll(':scope .default-content-wrapper > ul > li').forEach((navSection) => {
    const subList = navSection.querySelector(':scope > ul');
    if (!subList) return;

    navSection.classList.add('nav-drop');
    const button = createElement('button', '', '', { type: 'button', 'aria-expanded': 'false' });
    [...navSection.childNodes].forEach((node) => {
      if (node !== subList) button.append(node);
    });
    navSection.prepend(button);

    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      if (isDesktop.matches) {
        button.focus();
        toggleAllNavSections(navSections);
      }
      button.setAttribute('aria-expanded', !expanded);
    });
  });
}

function normalizePath(pathname) {
  return pathname.replace(/\/$/, '') || '/';
}

function markCurrentLinks(navSections) {
  if (!navSections) return;
  const { pathname, searchParams } = new URL(window.location.href);
  const currentPath = normalizePath(pathname);
  const currentCategory = searchParams.get('category') || '';

  navSections.querySelectorAll('.nav-drop.nav-current').forEach((drop) => {
    drop.classList.remove('nav-current');
  });
  navSections.querySelectorAll('a[href]').forEach((link) => {
    let target;
    try {
      target = new URL(link.getAttribute('href'), window.location.href);
    } catch {
      return;
    }
    const isCurrent = target.origin === window.location.origin
      && normalizePath(target.pathname) === currentPath
      && (target.searchParams.get('category') || '') === currentCategory;
    if (isCurrent) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    if (isCurrent) link.closest('.nav-drop')?.classList.add('nav-current');
  });
}

export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : ROUTES.nav;
  const fragment = await loadFragment(navPath);

  block.textContent = '';
  const nav = createElement('nav', '', '', { id: 'nav' });
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  ['brand', 'sections', 'tools', 'announcement'].forEach((name, i) => {
    nav.children[i]?.classList.add(`nav-${name}`);
  });

  const announcement = setupAnnouncement(nav);

  setupBrand(nav);

  const navSections = nav.querySelector('.nav-sections');
  setupDropdowns(navSections);
  markCurrentLinks(navSections);
  window.addEventListener(LOCATION_EVENT, () => markCurrentLinks(navSections));
  window.addEventListener('popstate', () => markCurrentLinks(navSections));
  const hamburger = createElement('div', 'nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => toggleMenu(nav, navSections));
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');

  toggleMenu(nav, navSections, isDesktop.matches);
  isDesktop.addEventListener('change', () => toggleMenu(nav, navSections, isDesktop.matches));
  window.addEventListener('keydown', closeOnEscape);
  nav.addEventListener('focusout', closeOnFocusLost);

  setupCart(nav);
  setupSearch(nav);
  setupAccount(nav);
  setupWishlist(nav);

  const navWrapper = createElement('div', 'nav-wrapper');
  if (announcement) navWrapper.append(announcement);
  navWrapper.append(nav);
  block.append(navWrapper);
}
