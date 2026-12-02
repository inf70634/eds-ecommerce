import { CUSTOMER_FIELDS } from '../constants.js';
import { createElement } from '../utils.js';

let instance = 0;

export function createCustomerFields(values = {}, { addressRequired = true } = {}) {
  instance += 1;
  const fields = createElement('div', 'commerce-fields');
  CUSTOMER_FIELDS.forEach(({
    name, label, type = 'text', autocomplete, maxLength,
  }, index) => {
    const id = `customer-${instance}-${name}`;
    const required = addressRequired || index < 2;
    const wrapper = createElement('div', 'commerce-field');
    const input = createElement('input', '', '', {
      id, name, type, autocomplete, maxlength: String(maxLength),
    });
    input.required = required;
    input.value = typeof values[name] === 'string' ? values[name] : '';
    wrapper.append(createElement('label', '', `${label}${required ? ' *' : ''}`, { for: id }), input);
    fields.append(wrapper);
  });
  return fields;
}

export function getCustomerValues(form) {
  const data = new FormData(form);
  return Object.fromEntries(
    CUSTOMER_FIELDS.map(({ name }) => [name, String(data.get(name) || '').trim()]),
  );
}

export function validateCustomerForm(form) {
  form.querySelectorAll('input').forEach((input) => {
    const blank = input.required && !input.value.trim();
    input.setCustomValidity(blank ? 'Please fill out this field.' : '');
  });
  return form.reportValidity();
}
