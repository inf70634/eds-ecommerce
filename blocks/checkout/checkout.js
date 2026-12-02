import { loadCSS } from '../../scripts/aem.js';
import { CART_EVENT, COMMERCE_LABELS, ROUTES } from '../../scripts/constants.js';
import {
  createCustomerFields, getCustomerValues, validateCustomerForm,
} from '../../scripts/components/customer-form.js';
import createOrderSummary, { createShopLink } from '../../scripts/components/order-summary.js';
import { getProfile } from '../../scripts/services/account.js';
import { getCheckoutItems, placeDemoOrder } from '../../scripts/services/orders.js';
import { createElement, formatPrice } from '../../scripts/utils.js';

export default async function decorate(block) {
  await loadCSS(`${window.hlx.codeBasePath}/styles/commerce.css`);
  const title = createElement('h1', '', 'Demo checkout');
  const notice = createElement('p', 'commerce-notice', COMMERCE_LABELS.demoNotice);
  const status = createElement('p', 'commerce-message', '', { role: 'alert' });
  block.replaceChildren(title, notice, status);
  block.setAttribute('aria-busy', 'true');
  let items;
  let profile;
  try {
    items = await getCheckoutItems();
    profile = getProfile();
  } catch (error) {
    status.textContent = error.message;
    block.append(createElement('a', 'button secondary', 'Review cart', { href: ROUTES.cart }), createShopLink());
    block.removeAttribute('aria-busy');
    return;
  }
  block.removeAttribute('aria-busy');
  const form = createElement('form', 'commerce-form');
  const submit = createElement('button', 'button primary', 'Place demo order', { type: 'submit' });
  form.append(createElement('h2', '', 'Delivery details'), createCustomerFields(profile), submit);
  const layout = createElement('div', 'commerce-layout');
  layout.append(form, createOrderSummary(items, { checkout: true }));
  block.append(layout);
  let submitting = false;
  let completed = false;
  const changed = () => {
    if (submitting || completed) return;
    submit.disabled = true;
    status.replaceChildren(
      createElement('span', '', 'Your cart changed. '),
      createElement('a', '', 'Reload checkout to review your order.', { href: ROUTES.checkout }),
    );
  };
  window.addEventListener(CART_EVENT, changed);
  form.addEventListener('input', (event) => event.target.setCustomValidity?.(''));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || completed || submit.disabled || !validateCustomerForm(form)) return;
    submitting = true;
    submit.disabled = true;
    submit.textContent = 'Saving demo order...';
    status.textContent = '';
    try {
      const { order, cartCleared } = await placeDemoOrder(getCustomerValues(form), items);
      completed = true;
      window.removeEventListener(CART_EVENT, changed);
      const confirmation = createElement('div', 'commerce-confirmation');
      const heading = createElement('h2', '', 'Demo order saved', { tabindex: '-1' });
      confirmation.append(
        heading,
        createElement('p', '', `Order ${order.id}`),
        createElement('p', '', `Demo total: ${formatPrice(order.total)}. No payment was taken and nothing will be shipped.`),
        createElement('a', 'button primary', 'View orders in account', { href: `${ROUTES.account}#orders` }),
        createShopLink(),
      );
      if (!cartCleared) {
        confirmation.append(createElement('p', '', 'Your order was saved, but the cart could not be cleared. Remove its items before placing another demo order.', { role: 'alert' }));
      }
      layout.replaceWith(confirmation);
      heading.focus();
    } catch (error) {
      status.textContent = error.message;
      submit.disabled = false;
      submit.textContent = 'Place demo order';
    } finally {
      submitting = false;
    }
  });
}
