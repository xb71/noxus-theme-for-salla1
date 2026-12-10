import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { product, type ProductsListSource } from '@salla.sa/twilight-theme-engine/api/product';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { ScrollCarousel } from '../common';
import { ProductCard } from '../product';
import { productsLayout } from '../../lib/homeContent';

export interface AdaptiveProductsProps {
  source: ProductsListSource;
  sourceValue?: string | number | number[] | null;
  title?: string;
  /** Most products to show (the API's page). */
  limit?: number;
  /** "View all" link, shown when the list has more than it shows. */
  displayAllUrl?: string;
  /** Becomes the section heading's id, for `aria-labelledby`. */
  id: string;
  /** The first section on the page loads its first image eagerly. */
  priority?: boolean;
  /** Called with the products once the list resolves (empty when there are none). */
  onResolve?: (items: Product[]) => void;
}

/**
 * Products from one source (latest, best sellers, offers, a category or a
 * hand-picked set), laid out by how many there are ({@link productsLayout}).
 * Every card is the theme's own product card, so price, stock, options and the
 * add-to-cart button behave exactly as in every other list of the store.
 */
export function AdaptiveProducts({
  source,
  sourceValue,
  title,
  limit = 8,
  displayAllUrl,
  id,
  priority = false,
  onResolve,
}: AdaptiveProductsProps) {
  const { t } = useTranslation();
  const query = useQuery(product.queries.list({ source, sourceValue: sourceValue ?? undefined, perPage: limit }));
  // Some sources answer with a whole page, whatever `perPage` asks for.
  const items = query.data?.items?.slice(0, limit) ?? [];
  const hasMore = Boolean(query.data?.next) || (query.data?.items?.length ?? 0) > limit;

  const onResolveRef = useRef(onResolve);
  useEffect(() => {
    onResolveRef.current = onResolve;
  });
  useEffect(() => {
    // Reports the products up once they are known, so a page can leave out
    // what depends on them (the kinds of delivery it explains, for one).
    // react-doctor-disable-next-line react-doctor/no-pass-data-to-parent
    if (query.isSuccess) onResolveRef.current?.(query.data?.items?.slice(0, limit) ?? []);
  }, [query.isSuccess, query.data, limit]);

  if (query.isError || (query.isSuccess && !items.length)) return null;
  if (!query.isSuccess) {
    // Hold the space while the list loads, without a heading that might vanish.
    return <div className="nx-products nx-products--loading" aria-hidden="true" />;
  }

  const layout = productsLayout(items.length);
  const headingId = `${id}-title`;
  const more = displayAllUrl && hasMore ? displayAllUrl : '';
  const heading = (
    <div className="nx-products__head">
      <h2 id={headingId} className="nx-section-title">
        {title}
      </h2>
      {more && (
        <Link to={more} className="nx-link-more">
          {t('blocks.home.display_all', 'View All')}
        </Link>
      )}
    </div>
  );

  if (layout === 'spotlight') {
    const [only] = items;
    return (
      <section className="nx-products nx-products--spotlight" aria-labelledby={headingId}>
        <div className="container">
          {heading}
          <div className="nx-spotlight">
            <ProductCard
              product={only}
              layout="horizontal"
              imagePriority={priority}
              sizes="(min-width: 768px) 55vw, 100vw"
            />
          </div>
        </div>
      </section>
    );
  }

  if (layout === 'grid') {
    return (
      <section className="nx-products nx-products--grid" aria-labelledby={headingId}>
        <div className="container">
          {heading}
          <ul className="nx-products__grid" style={{ ['--nx-cols' as string]: items.length }}>
            {items.map((item, index) => (
              <li key={item.id}>
                <ProductCard product={item} layout="vertical" imagePriority={priority && index < 2} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  return (
    <section className="nx-products nx-products--rail" aria-labelledby={headingId}>
      <div className="container">
        <div className="s-products-carousel s-products-carousel--vertical">
          <ScrollCarousel
            heading={heading}
            prevLabel={t('blocks.home.reviews_prev', 'Previous')}
            nextLabel={t('blocks.home.reviews_next', 'Next')}
          >
            {items.map((item, index) => (
              <div key={item.id} className="s-products-carousel__slide">
                <ProductCard product={item} layout="vertical" imagePriority={priority && index < 2} />
              </div>
            ))}
          </ScrollCarousel>
        </div>
      </div>
    </section>
  );
}
