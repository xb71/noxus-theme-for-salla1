/**
 * What the NOXUS home page shows, decided from the store's own data: how a
 * list of products is laid out, which sections and delivery kinds appear, and
 * the header menu of a store that has not built one. Pure functions, so every
 * rule is tested on its own (tests/lib/noxusContent.test.ts).
 */
import type { ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import type { Category, MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { productKind, settingScalar, settingValues, type ProductKind } from './noxus';

/* ---------- products ---------- */

/** How a list of this many products is laid out. */
export type ProductsLayout = 'none' | 'spotlight' | 'grid' | 'rail';

/**
 * One product is the store's feature and gets the width of the page; two to
 * four sit side by side in one row; more scroll in a rail. No products means
 * no section at all: no title over an empty box.
 */
export function productsLayout(count: number): ProductsLayout {
  if (count <= 0) return 'none';
  if (count === 1) return 'spotlight';
  if (count <= 4) return 'grid';
  return 'rail';
}

export interface ResolvedSource {
  source: ProductsListSource;
  sourceValue?: string | number[];
  titleKey: string;
  titleFallback: string;
  displayAllUrl?: string;
}

/**
 * The "NOXUS: Products" block's "products from" choice as the engine's list
 * source. Null while the merchant has not yet picked the category or the
 * products a choice needs, so the block shows nothing rather than everything.
 */
export function resolveSource(data: { source?: unknown; category?: unknown; chosen_products?: unknown }): ResolvedSource | null {
  const choice = settingScalar(data.source) ?? 'latest_products';
  switch (choice) {
    case 'most_sales':
      return { source: 'best_selling', titleKey: 'nx.products.best', titleFallback: 'Best sellers' };
    case 'offers':
      return { source: 'offers', titleKey: 'nx.products.offers', titleFallback: 'Offers', displayAllUrl: '/offers' };
    case 'category': {
      const id = settingScalar(data.category);
      return id ? { source: 'categories', sourceValue: id, titleKey: 'nx.products.latest', titleFallback: 'New in' } : null;
    }
    case 'chosen_products': {
      const ids = settingValues(data.chosen_products)
        .map(Number)
        .filter((n) => Number.isInteger(n) && n > 0);
      return ids.length ? { source: 'selected', sourceValue: ids, titleKey: 'nx.products.picked', titleFallback: 'Picked for you' } : null;
    }
    default:
      return { source: 'latest', titleKey: 'nx.products.latest', titleFallback: 'New in', displayAllUrl: '/products' };
  }
}

/** The kinds the delivery section explains, out of the products on the page. */
export function deliveryKinds(items: ReadonlyArray<{ type?: unknown }>): Set<ProductKind> {
  return new Set(items.map((item) => productKind(item.type)));
}

/* ---------- sections and menu ---------- */

/** Most sections the home page lists; the rest are a click away in the menu. */
export const STORE_SECTIONS_MAX = 8;

/** At most this many categories stand in for an empty header menu. */
export const CATEGORY_MENU_MAX = 7;

function usableCategories(list: Category[] | undefined): Category[] {
  return (list ?? []).filter(
    (c) => typeof c.name === 'string' && c.name.trim() !== '' && typeof c.url === 'string' && c.url !== ''
  );
}

/** Top-level categories worth a home tile: a name and a page. */
export function sectionCategories(list: Category[] | undefined): Category[] {
  return usableCategories(list).slice(0, STORE_SECTIONS_MAX);
}

/**
 * Menu items for a store whose header menu is empty: its categories, then
 * "All products". Nothing for a store with no categories either, so an empty
 * store shows no empty menu.
 */
export function categoryMenuItems(categories: Category[] | undefined, allProductsTitle: string): MenuItem[] {
  const top = usableCategories(categories).slice(0, CATEGORY_MENU_MAX);
  if (!top.length) return [];
  return [
    ...top.map((c, i) => ({
      id: `nx-category-${String(c.id)}`,
      title: c.name.trim(),
      url: c.url,
      order: i + 1,
      children: [],
      has_children: false,
    })),
    { id: 'nx-all-products', title: allProductsTitle, url: '/products', order: top.length + 1, children: [], has_children: false },
  ];
}
