import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { menu } from '@salla.sa/twilight-theme-engine/api/menu';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { MenuItem } from '@salla.sa/twilight-theme-engine/types';
import { pruneUntitled } from '../lib/menuOverflow';
import { categoryMenuItems } from '../lib/homeContent';
import { useHydrated } from './useHydrated';

export { categoryMenuItems, CATEGORY_MENU_MAX } from '../lib/homeContent';

/**
 * The header menu: the merchant's own (Salla dashboard, Menus), or, while that
 * menu is empty, the store's categories. A new store therefore has a way into
 * its products from the first visit, and the merchant's menu replaces this the
 * moment it has an item. Categories are asked for only when the menu is empty.
 */
export function useHeaderMenu(): { items: MenuItem[]; isSuccess: boolean; fromCategories: boolean } {
  const { t } = useTranslation();
  const header = useQuery(menu.queries.header());
  const own = useMemo(() => pruneUntitled(header.data ?? []), [header.data]);
  const menuEmpty = header.isSuccess && own.length === 0;
  // The categories stand in once the page is interactive: the server and the
  // browser can hold different cached categories, which would break hydration.
  const hydrated = useHydrated();
  const categories = useQuery({ ...category.queries.list(), enabled: menuEmpty });
  const fallback = useMemo(
    () =>
      menuEmpty && hydrated ? categoryMenuItems(categories.data, t('nx.nav.all_products', 'All products')) : [],
    [menuEmpty, hydrated, categories.data, t]
  );

  if (!menuEmpty) return { items: own, isSuccess: header.isSuccess, fromCategories: false };
  return { items: fallback, isSuccess: categories.isSuccess || categories.isError, fromCategories: true };
}
