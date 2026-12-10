import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import { ProductCard } from '../../../app/components/product/ProductCard';
import { PRODUCT_IMAGE_PLACEHOLDER } from '../../../app/lib/productImage';

const state = vi.hoisted(() => ({
  wishlist: [] as number[],
  showPriceAsDash: false,
  toggle: [] as number[],
}));

vi.mock('@salla.sa/twilight-theme-engine/hooks/useWishlist', () => ({
  useWishlist: () => ({
    has: (id: number) => state.wishlist.includes(id),
    toggle: (id: number) => state.toggle.push(id),
  }),
}));
vi.mock('@salla.sa/twilight-theme-engine/providers', () => ({
  useTwilight: () => ({
    store: { settings: { product: { show_price_as_dash: state.showPriceAsDash } } },
    theme: { settings: {} },
    currency: { code: 'SAR' },
  }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fallback?: string) => fallback ?? _k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useMoney', () => ({
  useMoney: () => ({ format: (v: unknown) => (v === null || v === undefined ? '-' : `${String(v)} SAR`) }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks', () => ({
  useNumber: () => ({ format: (n: number) => String(n) }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useAsset', () => ({
  useAsset: () => ({ isPlaceholder: () => false }),
}));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useHostAttributes', () => ({
  useHostAttributes: (attrs: Record<string, string>) => (el: HTMLElement | null) => {
    if (el) for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  },
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Image: ({ src, alt }: { src?: string; alt?: string }) => <img src={src} alt={alt} />,
}));
vi.mock('@salla.sa/twilight-components-react/add-product-button', () => ({
  SallaAddProductButton: React.forwardRef<HTMLElement, Record<string, unknown>>((props, ref) =>
    React.createElement('salla-add-product-button', { ref, 'data-status': props.productStatus, fill: props.fill })
  ),
}));
vi.mock('@salla.sa/twilight-components-react/button', () => ({
  SallaButton: ({ ariaLabel }: { ariaLabel: string }) => <button type="button" aria-label={ariaLabel} data-corner="true" />,
}));
vi.mock('../../../app/components/noxus/CardRegion', () => ({
  CardRegion: ({ product }: { product: { type?: string } }) => <p data-testid="nx-meta">{product.type}</p>,
}));
vi.mock('../../../app/lib/nativeBooking', () => ({ registerNativeBookingHook: () => {} }));

const product = (extra: Record<string, unknown> = {}) =>
  ({ id: 42, name: 'Test product', price: 10, image: { url: 'https://example.com/a.jpg' }, ...extra }) as never;

beforeEach(() => {
  state.wishlist = [];
  state.toggle = [];
  state.showPriceAsDash = false;
});
afterEach(cleanup);

describe('ProductCard (NOXUS fork)', () => {
  it('renders the NOXUS kind line under the title, in the server render', () => {
    const { getByTestId, container } = render(<ProductCard product={product({ type: 'codes' })} />);
    const meta = getByTestId('nx-meta');
    expect(meta.textContent).toBe('codes');
    expect(meta.closest('.s-product-card-content-main')).toBeTruthy();
    expect(container.querySelector('.s-product-card-content-title')?.nextElementSibling).toBe(meta);
  });

  it('leaves the kind line out of the minimal layout', () => {
    const { queryByTestId } = render(<ProductCard product={product()} layout="minimal" />);
    expect(queryByTestId('nx-meta')).toBeNull();
  });

  it('puts the wishlist heart in the footer, not over the photo', () => {
    const { container } = render(<ProductCard product={product()} />);
    const footer = container.querySelector('.s-product-card-content-footer')!;
    expect(footer.querySelector('[aria-label="Add or remove to wishlist"]')).toBeTruthy();
    expect(container.querySelector('.s-product-card-image [data-corner]')).toBeNull();
  });

  it('toggles the wishlist with a numeric id, and shows a saved string id as pressed', () => {
    state.wishlist = [42];
    const { container } = render(<ProductCard product={product({ id: '42' })} />);
    const heart = container.querySelector<HTMLButtonElement>('.s-product-card-content-footer button')!;
    expect(heart.getAttribute('aria-pressed')).toBe('true');
    expect(heart.getAttribute('data-id')).toBe('42');
    fireEvent.click(heart);
    expect(state.toggle).toEqual([42]);
  });

  it('asks for a solid add-to-cart button with a centred loader', () => {
    const { container } = render(<ProductCard product={product()} />);
    const btn = container.querySelector('salla-add-product-button')!;
    expect(btn.getAttribute('fill')).toBe('solid');
    expect(btn.getAttribute('loader-position')).toBe('center');
  });

  it('offers "notify me" on an out-of-stock card', () => {
    const { container } = render(<ProductCard product={product({ is_out_of_stock: true, status: 'out' })} />);
    expect(container.querySelector('salla-add-product-button')?.getAttribute('data-status')).toBe('out-and-notify');
  });

  it('shows the placeholder for a product with no photo', () => {
    const { container } = render(<ProductCard product={product({ image: undefined })} />);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(PRODUCT_IMAGE_PLACEHOLDER);
    expect(container.querySelector('[data-image-placeholder="true"]')).toBeTruthy();
  });

  it('shows a dash for a zero price when the store asks for it', () => {
    state.showPriceAsDash = true;
    const { container } = render(<ProductCard product={product({ price: 0 })} />);
    expect(container.querySelector('.s-product-card-price')?.textContent).toBe('-');
  });

  it('keeps a zero price when the dash option is off', () => {
    const { container } = render(<ProductCard product={product({ price: 0 })} />);
    expect(container.querySelector('.s-product-card-price')?.textContent).toBe('0 SAR');
  });

  it('survives a layout change without errors', () => {
    const { rerender, unmount } = render(<ProductCard product={product()} layout="vertical" />);
    expect(() => rerender(<ProductCard product={product()} layout="horizontal" />)).not.toThrow();
    expect(() => unmount()).not.toThrow();
  });
});
