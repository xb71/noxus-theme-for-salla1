import { memo } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { AdaptiveProducts } from '../noxus/AdaptiveProducts';
import { resolveSource } from '../../lib/homeContent';
import { blockLimit } from '../../lib/blockLimit';

export interface NoxusProductsProps {
  data: {
    title?: string;
    /** latest_products | most_sales | offers | category | chosen_products */
    source?: unknown;
    category?: unknown;
    chosen_products?: unknown;
    limit?: number | string;
    position?: number;
    [key: string]: unknown;
  };
}

/**
 * "NOXUS: Products" home block. The merchant picks where the products come
 * from; the layout follows how many there are (see AdaptiveProducts), so the
 * same block suits a store with one product and a store with hundreds.
 */
export const NoxusProducts = memo(function NoxusProducts({ data }: NoxusProductsProps) {
  const { t } = useTranslation();
  const resolved = resolveSource(data);
  if (!resolved) return null;
  const title = typeof data.title === 'string' && data.title.trim() ? data.title.trim() : t(resolved.titleKey, resolved.titleFallback);
  return (
    <AdaptiveProducts
      id={`nx-products-${data.position ?? 0}`}
      source={resolved.source}
      sourceValue={resolved.sourceValue}
      title={title}
      limit={blockLimit(data.limit) ?? 8}
      displayAllUrl={resolved.displayAllUrl}
      priority={(data.position ?? 99) <= 1}
    />
  );
});
