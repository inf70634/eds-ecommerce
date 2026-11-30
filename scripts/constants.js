export const SITE_NAME = 'Planted';

export const ROUTES = {
  home: '/',
  shop: '/shop',
  newArrivals: '/new-arrivals',
  blog: '/blog',
  cart: '/cart',
  checkout: '/checkout',
  account: '/account',
  search: '/search',
  contact: '/contact',
  nav: '/nav',
  footer: '/footer',
};

export const SEARCH_INDEX_URL = '/query-index.json';
export const SEARCH_INDEX_LIMIT = 1000;
export const SEARCH_EXCLUDED_PATHS = [
  ROUTES.nav, ROUTES.footer, ROUTES.cart, ROUTES.checkout, ROUTES.account,
  ROUTES.search, '/products', '/categories', '/fragments', '/drafts', '/data',
];

export const PRODUCTS_PATH = '/products';
export const CATEGORIES_PATH = '/categories';
export const PRODUCTS_INDEX_URL = '/products-index.json';
export const CATEGORIES_INDEX_URL = '/categories-index.json';
export const INDEX_PAGE_LIMIT = 500;

export const categoryUrl = (slug) => `${CATEGORIES_PATH}/${slug}`;

export const SHEETS = {
  articles: 'articles',
};

export const CART_STORAGE_KEY = 'planted-cart';
export const WISHLIST_STORAGE_KEY = 'planted-wishlist';
export const CART_EVENT = 'cart:change';
export const WISHLIST_EVENT = 'wishlist:change';
export const PROFILE_STORAGE_KEY = 'planted-profile';
export const ORDERS_STORAGE_KEY = 'planted-orders';
export const ORDERS_EVENT = 'orders:change';
export const LOCATION_EVENT = 'location:change';

export const COMMERCE_LABELS = {
  continueShopping: 'Continue shopping',
  viewCart: 'View cart',
  subtotal: 'Subtotal',
  demoNotice: 'Demo only. No payment, delivery or secure login. Data stays in this browser. Use sample details, not real personal information.',
};

export const ACCOUNT_SECTIONS = [
  { id: 'profile', label: 'My profile', description: 'Your details, ready for your next green addition.' },
  { id: 'wishlist', label: 'My wishlist', description: 'A little collection of things you love.' },
  { id: 'orders', label: 'My orders', description: 'All your demo orders, in one place.' },
];

export const CUSTOMER_FIELDS = [
  {
    name: 'name', label: 'Full name', autocomplete: 'name', maxLength: 100,
  },
  {
    name: 'email', label: 'Email', type: 'email', autocomplete: 'email', maxLength: 254,
  },
  {
    name: 'address', label: 'Street address', autocomplete: 'street-address', maxLength: 200,
  },
  {
    name: 'city', label: 'City', autocomplete: 'address-level2', maxLength: 100,
  },
  {
    name: 'region', label: 'State / region', autocomplete: 'address-level1', maxLength: 100,
  },
  {
    name: 'postalCode', label: 'Postal code', autocomplete: 'postal-code', maxLength: 20,
  },
  {
    name: 'country', label: 'Country', autocomplete: 'country-name', maxLength: 100,
  },
];

export const LISTING_ROWS = 3;
export const LISTING_FALLBACK_COLUMNS = 4;
export const RELATED_COUNT = 4;
export const MAX_QUANTITY = 10;
export const LOW_STOCK = 5;
export const DEFAULT_STOCK = 50;
export const LIMITED_STOCK = 3;

export const SORTS = {
  featured: { label: 'Featured' },
  'price-asc': { label: 'Price: low to high', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high to low', compare: (a, b) => b.price - a.price },
  rating: { label: 'Top rated', compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
};
