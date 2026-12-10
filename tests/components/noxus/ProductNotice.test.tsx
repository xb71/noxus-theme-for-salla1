import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import ar from '../../../locales/ar.json';
import { ProductNotice } from '../../../app/components/noxus/ProductNotice';

const theme = vi.hoisted(() => ({ settings: {} as Record<string, unknown> }));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useTheme', () => ({
  useTheme: () => ({ settings: theme.settings, color: {}, font: undefined, isRTL: true }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (k: string, f?: string) => (ar as Record<string, string>)[k] ?? f ?? k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));

const REGIONS = {
  nx_region_sa_category: [{ value: '111' }],
  nx_region_sa_tags: 'ksa',
  nx_region_us_category: '222',
  nx_region_global_category: '333',
  nx_region_global_tags: 'global',
};

/** A digital card unless the test says otherwise. */
const product = (extra: Record<string, unknown>) => ({ id: 1, name: 'x', type: 'codes', ...extra }) as never;

describe('ProductNotice', () => {
  beforeEach(() => {
    theme.settings = { ...REGIONS };
    window.sessionStorage.clear();
  });
  afterEach(cleanup);

  it('before regions are mapped, a card shows only how it is received', () => {
    theme.settings = {};
    const { container, getByText } = render(<ProductNotice product={product({ tags: [{ name: 'ksa' }] })} />);
    expect(getByText(ar['nx.delivery.code'])).toBeTruthy();
    expect(container.querySelector('.nx-notice__statement')).toBeNull();
  });

  it('states the region from the product category', () => {
    const { getByText } = render(<ProductNotice product={product({ category: { id: 222 } })} />);
    expect(getByText('هذا الكود مخصّص للحسابات المسجّلة في: الولايات المتحدة.')).toBeTruthy();
  });

  it('states the region from a tag', () => {
    const { getByText } = render(<ProductNotice product={product({ tags: [{ name: 'KSA' }] })} />);
    expect(getByText('هذا الكود مخصّص للحسابات المسجّلة في: السعودية.')).toBeTruthy();
  });

  it('uses the provider wording for global products', () => {
    const { getByText } = render(<ProductNotice product={product({ tags: [{ name: 'global' }] })} />);
    expect(getByText(ar['nx.notice.region_global'])).toBeTruthy();
  });

  it('says plainly when a card has no region in its data, instead of guessing', () => {
    const { getByText, container } = render(<ProductNotice product={product({ name: 'بطاقة ستيم أمريكي' })} />);
    expect(getByText(ar['nx.notice.unknown'])).toBeTruthy();
    expect(container.querySelector('.nx-notice--unknown')).toBeTruthy();
  });

  it('shows no region text on a mod (a digital file): only how it is received', () => {
    const { container, getByText } = render(<ProductNotice product={product({ type: 'digital', name: 'مود' })} />);
    expect(getByText(ar['nx.delivery.file'])).toBeTruthy();
    expect(container.textContent).not.toContain('منطقة');
    expect(container.querySelector('.nx-notice--plain')).toBeTruthy();
  });

  it('shows nothing on an accessory with no region mark and no delivery note', () => {
    const { container } = render(<ProductNotice product={product({ type: 'product', name: 'يد تحكم' })} />);
    expect(container.innerHTML).toBe('');
  });

  it('still shows the region when the merchant marked a non-card product', () => {
    const { getByText } = render(<ProductNotice product={product({ type: 'service', tags: [{ name: 'ksa' }] })} />);
    expect(getByText('هذا الكود مخصّص للحسابات المسجّلة في: السعودية.')).toBeTruthy();
  });

  it('follows the merchant choice of region product types', () => {
    theme.settings = { ...REGIONS, nx_region_types: [{ value: 'codes' }, { value: 'service' }] };
    const { getByText } = render(<ProductNotice product={product({ type: 'service' })} />);
    expect(getByText(ar['nx.notice.unknown'])).toBeTruthy();
  });

  it('uses the merchant delivery text when set, and adds one for shipped goods', () => {
    theme.settings = { ...REGIONS, nx_delivery_physical: 'يُشحن خلال يومي عمل.' };
    const { getByText } = render(<ProductNotice product={product({ type: 'product' })} />);
    expect(getByText('يُشحن خلال يومي عمل.')).toBeTruthy();
  });

  it('warns when the shopper picked another region in this visit', () => {
    window.sessionStorage.setItem('nx:region', 'sa');
    const { container } = render(<ProductNotice product={product({ category: { id: 222 } })} />);
    expect(container.querySelector('.nx-notice--warn')).toBeTruthy();
    expect(container.querySelector('.nx-notice__differs')?.textContent).toContain('السعودية');
  });

  it('does not warn for a global product', () => {
    window.sessionStorage.setItem('nx:region', 'sa');
    const { container } = render(<ProductNotice product={product({ tags: [{ name: 'global' }] })} />);
    expect(container.querySelector('.nx-notice--warn')).toBeNull();
  });

  it('links help and returns pages only when set', () => {
    theme.settings = { ...REGIONS, nx_returns_url: '/p/returns' };
    const { container } = render(<ProductNotice product={product({ tags: [{ name: 'ksa' }] })} />);
    const links = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/p/returns']);
  });
});
