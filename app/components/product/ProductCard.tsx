import { memo, useCallback, useEffect, useMemo } from 'react';
import { SallaAddProductButton } from '@salla.sa/twilight-components-react/add-product-button';
import { SallaButton } from '@salla.sa/twilight-components-react/button';
import { Image } from '@salla.sa/twilight-theme-engine/common';
import { useNumber } from '@salla.sa/twilight-theme-engine/hooks';
import { useAsset } from '@salla.sa/twilight-theme-engine/hooks/useAsset';
import { useHostAttributes } from '@salla.sa/twilight-theme-engine/hooks/useHostAttributes';
import { useMoney } from '@salla.sa/twilight-theme-engine/hooks/useMoney';
import { useWishlist } from '@salla.sa/twilight-theme-engine/hooks/useWishlist';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import type { Product } from '@salla.sa/twilight-theme-engine/types';
import { registerNativeBookingHook } from '../../lib/nativeBooking';
import { withImageFallback } from '../../lib/productImage';
import { withPriceDash } from '../../lib/priceDash';
import type { RegionKey } from '../../lib/noxus';
import { CardRegion } from '../noxus/CardRegion';
import { isBetaProduct, saysBeta } from '../../lib/productStatus';
import { useShowPriceAsDash } from './PriceAmount';
import { WishlistHeartButton } from './WishlistHeartButton';

const PRODUCT_IMAGE_SRCSET_WIDTHS = [150, 300, 450, 600] as const;
/** Matches `.s-products-list-vertical-cards`: 2-col below 768px, 4-col above. */
const PRODUCT_IMAGE_SIZES = '(min-width: 768px) 25vw, 50vw';
/** fullImage / minimal slots in FeaturedProductsStyle3 (`lg:grid-cols-2`). */
const PRODUCT_WIDE_IMAGE_SIZES = '(min-width: 1024px) 50vw, 100vw';

export type ProductCardLayout = 'vertical' | 'horizontal' | 'fullImage' | 'minimal' | 'special';

export interface ProductCardProps {
  product: Product;
  layout?: ProductCardLayout;
  className?: string;
  withShadow?: boolean;
  withQuantity?: boolean;
  withoutAddButton?: boolean;
  index?: number;
  imagePriority?: boolean;
  /** Overrides the layout-based image `sizes` hint. */
  sizes?: string;
  /** NOXUS: the account region the list was fetched for, shown on the card. */
  nxRegion?: RegionKey;
}

/**
 * Theme fork of the engine `ProductCard` (see FORKS.md), registered as
 * `product:card` so every list in the store uses it.
 *
 * What it changes, all in the server render (nothing moves after hydration,
 * which the old wrapper's DOM edits did):
 *  - NOXUS line under the title: the product kind (from Salla's product type)
 *    and, only for products sold per account region, the region;
 *  - a solid add-to-cart button with a centred loader;
 *  - on vertical cards the wishlist heart sits in the footer beside the button,
 *    not over the photo;
 *  - a product with no photo shows the theme's placeholder; a zero price shows
 *    "-" when the store asks for it;
 *  - inside the Salla app a booking product's button opens the native booking.
 */
export const ProductCard = memo(function ProductCard({
  product: rawProduct,
  layout = 'vertical',
  className = '',
  withShadow = false,
  withQuantity = false,
  withoutAddButton = false,
  index = 0,
  imagePriority = false,
  sizes,
  nxRegion,
}: ProductCardProps) {
  const { format } = useMoney();
  const { t } = useTranslation();
  const { store, theme, currency } = useTwilight();
  const wishlist = useWishlist();
  const { isPlaceholder } = useAsset();
  const { format: formatNumber } = useNumber();
  const showPriceAsDash = useShowPriceAsDash();

  const { product, usesPlaceholder } = useMemo(() => {
    const withImage = withImageFallback(rawProduct);
    return {
      product: withPriceDash(withImage.product, showPriceAsDash),
      usesPlaceholder: withImage.isPlaceholder,
    };
  }, [rawProduct, showPriceAsDash]);

  useEffect(() => {
    registerNativeBookingHook();
  }, []);

  // Out-of-stock cards offer "notify me when available" unless the merchant
  // switched `notify_when_available_in_card` off.
  const notifyInCard = theme?.settings?.notify_when_available_in_card !== false;
  const addButtonStatus =
    notifyInCard && product.is_out_of_stock && product.type !== 'donating' && product.type !== 'financial_support'
      ? 'out-and-notify'
      : product.status;

  const addButtonRef = useHostAttributes({ fill: 'solid', width: 'wide', 'loader-position': 'center' });

  const isVertical = layout === 'vertical';
  const isHorizontal = layout === 'horizontal';
  const isFullImage = layout === 'fullImage';
  const isMinimal = layout === 'minimal';
  const isSpecial = layout === 'special';

  const productId = Number(product.id);
  const inWishlist = wishlist.has(productId);
  const toggleWishlist = useCallback(() => wishlist.toggle(productId), [wishlist, productId]);
  const wishlistLabel = t('pages.wishlist.toggle', 'Add or remove to wishlist');
  const wishlistClass = `s-product-card-wishlist-btn animated ${inWishlist ? 's-product-card-wishlist-added pulse-anime' : 'not-added un-favorited'}`;

  const fitImageHeight = store?.settings?.product?.fit_type;

  const badge = (() => {
    if (product?.preorder?.label && typeof product.preorder.label === 'string') {
      return <div className="s-product-card-promotion-title">{product.preorder.label}</div>;
    }
    if (product.promotion_title) {
      // NOXUS: a badge that says "beta" gets the beta look, so it reads as a status, not a sale.
      const beta = saysBeta(product.promotion_title) ? ' nx-badge--beta' : '';
      return <div className={`s-product-card-promotion-title${beta}`}>{product.promotion_title}</div>;
    }
    if (isBetaProduct(rawProduct)) {
      return <div className="s-product-card-promotion-title nx-badge--beta">{t('nx.badge.beta', 'BETA')}</div>;
    }
    if (withQuantity && product?.quantity) {
      return (
        <div className="s-product-card-quantity">
          {t('pages.products.remained', 'Remained')} {formatNumber(product.quantity)}
        </div>
      );
    }
    if (withQuantity && product?.is_out_of_stock) {
      return <div className="s-product-card-out-badge">{t('pages.products.out_of_stock', 'Out of Stock')}</div>;
    }
    return null;
  })();

  // List responses can convert prices to the visitor's currency while keeping the source currency.
  const priceOptions = { currency: currency?.code ?? product.currency };
  const price = (() => {
    if (product.is_on_sale && product.sale_price) {
      return (
        <div className="s-product-card-sale-price">
          <h4>{format(product.sale_price, priceOptions)}</h4>
          {product.regular_price && <span>{format(product.regular_price, priceOptions)}</span>}
        </div>
      );
    }
    if (product.starting_price) {
      return (
        <div className="s-product-card-starting-price">
          <p>{t('pages.products.starting_price', 'Starting from')}</p>
          <h4>{format(product.starting_price, priceOptions)}</h4>
        </div>
      );
    }
    return <h4 className="s-product-card-price">{format(product.price, priceOptions)}</h4>;
  })();

  const cardClassName = [
    's-product-card',
    's-product-card-entry',
    isVertical ? 's-product-card-vertical' : '',
    isHorizontal ? 's-product-card-horizontal' : '',
    fitImageHeight && (isVertical || isHorizontal) ? 's-product-card-fit-height' : '',
    isSpecial ? 's-product-card-special' : '',
    isFullImage ? 's-product-card-full-image' : '',
    isMinimal ? 's-product-card-minimal' : '',
    product?.donation ? 's-product-card-donation' : '',
    withShadow ? 's-product-card-shadow' : '',
    product?.is_out_of_stock ? 's-product-card-out-of-stock' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const imageFitClass = usesPlaceholder || isPlaceholder(product.image?.url) ? 'contain' : fitImageHeight || 'cover';
  const wishlistInFooter = isVertical || isHorizontal || isFullImage;

  return (
    <div
      id={`product-card-${product.id}`}
      className={cardClassName}
      data-product-id={product.id}
      data-image-placeholder={usesPlaceholder ? 'true' : undefined}
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className={isFullImage ? 's-product-card-image-full' : 's-product-card-image'}>
        <a href={product.url} aria-label={product.image?.alt || product.name}>
          <Image
            className={`s-product-card-image-${imageFitClass}`}
            src={product.image?.url}
            alt={product.image?.alt ?? product.name}
            width={300}
            height={300}
            sizes={sizes ?? (isFullImage || isMinimal ? PRODUCT_WIDE_IMAGE_SIZES : PRODUCT_IMAGE_SIZES)}
            srcSetWidths={PRODUCT_IMAGE_SRCSET_WIDTHS}
            aspectRatio="1/1"
            priority={imagePriority}
          />
          {!isFullImage && !isMinimal && badge}
        </a>
        {isFullImage && <a href={product.url} aria-label={product.name} className="s-product-card-overlay" />}
        {!wishlistInFooter && (
          <SallaButton
            shape="icon"
            fill="outline"
            color="light"
            ariaLabel={wishlistLabel}
            className={wishlistClass}
            onClick={toggleWishlist}
            data-id={product.id}
          >
            <i className="sicon-heart" />
          </SallaButton>
        )}
      </div>
      <div className="s-product-card-content">
        {isSpecial && product?.quantity && (
          <div className="s-product-card-content-pie">
            <span>
              <b>{formatNumber(product.quantity)}</b>
              {t('pages.products.remained', 'Remained')}
            </span>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -1 36 34" className="s-product-card-content-pie-svg">
              <circle cx="16" cy="16" r="15.9155" className="s-product-card-content-pie-svg-base" />
              <circle cx="16" cy="16" r="15.9155" className="s-product-card-content-pie-svg-bar" />
            </svg>
          </div>
        )}

        <div className={`s-product-card-content-main ${isSpecial ? 's-product-card-content-extra-padding' : ''}`}>
          <h3 className="s-product-card-content-title">
            <a href={product.url}>{product.name}</a>
          </h3>
          {product.subtitle && !isMinimal && (
            <p className="s-product-card-content-subtitle opacity-80">{product.subtitle}</p>
          )}
          {!isMinimal && <CardRegion product={rawProduct} hint={nxRegion} />}
        </div>

        <div className={`s-product-card-content-sub ${isSpecial ? 's-product-card-content-extra-padding' : ''}`}>
          {!product?.donation?.can_donate && price}
          {product.rating?.stars && (
            <div className="s-product-card-rating">
              <i className="sicon-star2 text-orange-300" aria-hidden="true" />
              <span>{product.rating.stars}</span>
            </div>
          )}
        </div>

        {!withoutAddButton && (
          <div className="s-product-card-content-footer gap-2">
            <SallaAddProductButton
              ref={addButtonRef}
              fill="solid"
              width="wide"
              productId={product.id}
              productStatus={addButtonStatus}
              productType={product.type}
              hasPreOrder={product.has_preorder_campaign}
            />
            {wishlistInFooter && (
              <WishlistHeartButton
                productId={productId}
                ariaLabel={wishlistLabel}
                pressed={inWishlist}
                className={wishlistClass}
                onClick={toggleWishlist}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
});

export default ProductCard;
