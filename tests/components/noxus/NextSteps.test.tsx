import React from 'react';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import ar from '../../../locales/ar.json';
import { NextSteps } from '../../../app/components/noxus/NextSteps';
import { orderKinds } from '../../../app/lib/noxus';

const theme = vi.hoisted(() => ({ settings: {} as Record<string, unknown> }));
vi.mock('@salla.sa/twilight-theme-engine/hooks/useTheme', () => ({
  useTheme: () => ({ settings: theme.settings }),
}));
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (k: string, f?: string) => (ar as Record<string, string>)[k] ?? f ?? k }),
}));
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}));

beforeEach(() => {
  theme.settings = {};
});
afterEach(cleanup);

describe('orderKinds', () => {
  it('reads each line’s product type, once, in a fixed order', () => {
    expect(
      orderKinds([{ product: { type: 'product' } }, { type: 'codes' }, { product: { type: 'codes' } }, { type: 'digital' }])
    ).toEqual(['code', 'file', 'physical']);
  });

  it('adds nothing for lines without a type', () => {
    expect(orderKinds([{}, { product: null }])).toEqual([]);
    expect(orderKinds(undefined)).toEqual([]);
  });
});

describe('NextSteps', () => {
  it('says only what applies to the order’s kinds, with the region reminder for codes', () => {
    const { container } = render(<NextSteps kinds={['code', 'file']} reference="123" context="thank-you" />);
    const text = container.textContent ?? '';
    expect(text).toContain(ar['nx.delivery.code']);
    expect(text).toContain(ar['nx.delivery.file']);
    expect(text).toContain(ar['nx.next.code_region']);
    expect(text).not.toContain(ar['nx.next.physical_default']);
    expect(text).toContain('#123');
  });

  it('a mod-only order gets no region reminder', () => {
    const { container } = render(<NextSteps kinds={['file']} context="order" />);
    expect(container.textContent).not.toContain(ar['nx.next.code_region']);
  });

  it('shipped goods point to the order page', () => {
    const { container } = render(<NextSteps kinds={['physical']} context="order" />);
    expect(container.textContent).toContain(ar['nx.next.physical_default']);
  });

  it('uses the merchant’s own delivery text', () => {
    theme.settings = { nx_delivery_code: 'يصلك الكود خلال دقائق عادةً.' };
    const { container } = render(<NextSteps kinds={['code']} context="thank-you" />);
    expect(container.textContent).toContain('يصلك الكود خلال دقائق عادةً.');
  });

  it('links support and the order only when there is somewhere to go', () => {
    theme.settings = { nx_support_url: '/p/support' };
    const { container } = render(<NextSteps kinds={[]} orderUrl="/account/orders/9" context="thank-you" />);
    expect([...container.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/p/support',
      '/account/orders/9',
    ]);
  });

  it('renders nothing when there is nothing true to say', () => {
    const { container } = render(<NextSteps kinds={[]} context="order" />);
    expect(container.innerHTML).toBe('');
  });
});
