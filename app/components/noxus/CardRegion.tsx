import { useMemo } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { useRouteLocation } from '../../hooks/useRouteLocation';
import {
  productKind,
  readRegions,
  regionStatus,
  regionTypes,
  setting,
  type RegionKey,
} from '../../lib/noxus';
import { RegionIcon } from './RegionIcon';

/** Category id in a listing URL: `/slug/c123`. */
function listingCategoryId(pathname: string): string | null {
  const m = /\/c(\d+)\/?$/.exec(pathname);
  return m ? m[1] : null;
}

/**
 * The line under a card's title: what the product is (from Salla's product
 * type) and, only for products sold per account region, which region.
 *
 * Region sources, in order: the region the list was fetched for (`hint`), the
 * product's own region tag or category, or the region category whose listing
 * the card sits in. A region-type product with none of those says so; any
 * other product shows no region at all.
 */
export function CardRegion({ product, hint }: { product: unknown; hint?: RegionKey }) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const { pathname } = useRouteLocation();
  const regions = useMemo(() => readRegions(settings), [settings]);
  const types = useMemo(() => regionTypes(settings), [settings]);
  const p = product as { type?: unknown };

  let listingHint: RegionKey | undefined = hint;
  if (!listingHint) {
    const id = listingCategoryId(pathname);
    listingHint = id ? regions.find((r) => r.categoryId === id)?.key : undefined;
  }
  // The listing only counts for products the merchant sells per region.
  const status = regionStatus(p as never, regions, types, hint ?? null);
  const fromListing =
    status.state === 'missing' && listingHint ? { state: 'known' as const, regions: [listingHint] } : null;
  const region = fromListing ?? status;

  const kind = productKind(p.type);
  const showKind = setting(settings, 'nx_card_kind') !== false && kind !== 'other';
  if (!showKind && region.state === 'off') return null;

  return (
    <p className="nx-card-meta">
      {showKind && (
        <span className="nx-card-meta__kind" data-kind={kind}>
          {t(`nx.kind.${kind}`, kind)}
        </span>
      )}
      {region.state === 'known' &&
        region.regions.map((k) => (
          <span key={k} className="nx-card-meta__region" data-region={k}>
            <span className="sr-only">{t('nx.region.card_label', 'Activation region')}: </span>
            <RegionIcon region={k} className="nx-card-meta__flag" />
            {t(`nx.region.${k}`, k)}
          </span>
        ))}
      {region.state === 'missing' && (
        <span className="nx-card-meta__region nx-card-meta__region--unknown">
          {t('nx.card.region_unknown', 'Region not stated')}
        </span>
      )}
    </p>
  );
}
