import { useCallback, useState } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { AdaptiveProducts } from '../noxus/AdaptiveProducts';
import { StoreSections } from '../noxus/StoreSections';
import { NoxusDelivery } from './NoxusDelivery';
import { deliveryKinds } from '../../lib/homeContent';
import type { ProductKind } from '../../lib/noxus';

/**
 * The home page of a store whose merchant has placed no blocks yet. The engine
 * draws its `latest-products` block there; NOXUS draws this instead, under the
 * mountain hero, from the store's own data and nothing else:
 *
 *  1. its newest products, laid out by how many there are (one product is a
 *     full-width feature, a few share a row, many scroll);
 *  2. its sections (categories), once there are two or more;
 *  3. how an order reaches the customer, for the kinds of products it sells.
 *
 * Each part leaves the page when it has nothing to say, so an empty store
 * shows the hero and nothing that looks unfinished. Once the merchant places
 * blocks in the theme editor, the page is theirs and this is not drawn.
 */
export function NoxusHomeDefault() {
  const { t } = useTranslation();
  const [kinds, setKinds] = useState<Set<ProductKind> | null>(null);
  const onProducts = useCallback((items: Product[]) => setKinds(deliveryKinds(items)), []);

  return (
    <div className="nx-home-default">
      <AdaptiveProducts
        id="nx-home-latest"
        source="latest"
        limit={8}
        title={t('nx.products.latest', 'New in the store')}
        displayAllUrl="/products"
        priority
        onResolve={onProducts}
      />
      <StoreSections id="nx-home-sections" />
      {kinds && (kinds.has('code') || kinds.has('file') || kinds.has('physical')) && (
        <NoxusDelivery
          data={{
            position: 90,
            show_code: kinds.has('code'),
            show_file: kinds.has('file'),
            show_physical: kinds.has('physical'),
          }}
        />
      )}
    </div>
  );
}
