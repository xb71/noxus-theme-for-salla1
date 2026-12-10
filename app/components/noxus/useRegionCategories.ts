import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { category } from '@salla.sa/twilight-theme-engine/api/category';
import type { Category } from '@salla.sa/twilight-theme-engine/types';
import { sameCategory, type RegionConfig, type RegionKey } from '../../lib/noxus';

export interface ResolvedRegion extends RegionConfig {
  category: Category | null;
  /** Numeric id the products API takes in `source_value[]`, when known. */
  numericId: number | null;
}

function flatten(list: Category[]): Category[] {
  return list.flatMap((c) => [c, ...flatten((c.sub_categories ?? c.items ?? []) as Category[])]);
}

/**
 * The store's category tree (one cached request, shared with the menus) joined
 * to the merchant's region settings, so each region knows its category's name,
 * URL and numeric id.
 */
export function useRegionCategories(regions: RegionConfig[]) {
  const query = useQuery({ ...category.queries.list(), enabled: regions.length > 0 });

  const resolved = useMemo(() => {
    const all = flatten(query.data ?? []);
    const byKey = new Map<RegionKey, ResolvedRegion>();
    for (const r of regions) {
      const match = all.find((c) => sameCategory(r.categoryId, c as never)) ?? null;
      const raw = (match as { id_?: unknown } | null)?.id_ ?? r.categoryId;
      const numericId = raw !== null && raw !== undefined && /^\d+$/.test(String(raw)) ? Number(raw) : null;
      byKey.set(r.key, { ...r, category: match, numericId });
    }
    return byKey;
  }, [query.data, regions]);

  return { resolved, isLoading: query.isLoading };
}
