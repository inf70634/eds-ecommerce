export const SITE_NAME = 'Planted';

export const ROUTES = {
  home: '/',
  shop: '/shop',
  product: '/product',
  cart: '/cart',
  checkout: '/checkout',
  account: '/account',
  contact: '/contact',
  nav: '/nav',
};

export const productUrl = (sku) => `${ROUTES.product}?sku=${encodeURIComponent(sku)}`;
export const categoryUrl = (slug) => `${ROUTES.shop}?category=${slug}`;

export const SHEETS = {
  products: 'products',
};

export const CART_STORAGE_KEY = 'planted-cart';
export const WISHLIST_STORAGE_KEY = 'planted-wishlist';
export const CART_EVENT = 'cart:change';
export const WISHLIST_EVENT = 'wishlist:change';

export const LISTING_ROWS = 3;
export const LISTING_FALLBACK_COLUMNS = 4;
export const RELATED_COUNT = 4;
export const MAX_QUANTITY = 10;
export const LOW_STOCK = 5;

export const SORTS = {
  featured: { label: 'Featured' },
  'price-asc': { label: 'Price: low to high', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Price: high to low', compare: (a, b) => b.price - a.price },
  rating: { label: 'Top rated', compare: (a, b) => b.rating - a.rating || b.reviews - a.reviews },
};
