/**
 * Local preview only: a sample NOXUS order (a card, a mod and an accessory) so
 * the thank-you and order pages can be seen without placing an order. Loaded
 * with a dynamic import behind `import.meta.env.DEV`, so production builds do
 * not contain it, and the real routes never return it.
 */
import type { ThankYouPageProps } from '@salla.sa/twilight-theme-engine/routes/thank-you';
import type { OrderSinglePageProps } from '@salla.sa/twilight-theme-engine/routes/account/orders';

export const SAMPLE_ORDER_ID = 'preview';

const money = (amount: number) => ({ amount, currency: 'SAR' });

const lines = [
  { id: 1, name: 'بطاقة PlayStation Store (السعودية) — عينة', type: 'codes', price: 100 },
  { id: 2, name: 'حزمة مودات رسومية للسباقات (PC) — عينة', type: 'digital', price: 45 },
  { id: 3, name: 'يد تحكم لاسلكية — عينة', type: 'product', price: 189 },
];

function sampleOrder() {
  const subTotal = lines.reduce((sum, l) => sum + l.price, 0);
  return {
    id: 0,
    reference_id: 'NX-PREVIEW',
    references: { checkout: null },
    type: 'order',
    features: { shippable: true, digitalable: true, multiple_shipments_supported: false, show_weight: false, is_read: true },
    actions: { cancellable: false, reorderable: false, payable: false, rateable: false },
    customer: { id: 0 },
    amounts: {
      sub_total: money(subTotal),
      tax: { percent: '15', amount: money(Math.round(subTotal * 0.15)) },
      discounts: [],
      total: money(Math.round(subTotal * 1.15)),
    },
    exchange_rate: { base_currency: 'SAR', exchange_currency: 'SAR', rate: '1' },
    currency: 'SAR',
    urls: { customer: '' },
    status: { name: 'عينة: بانتظار المراجعة' },
    weight: null,
    tags: [],
    payment: { method: 'bank' },
    source: { type: 'store', value: null, device: 'desktop' },
    created_at: { date: '', timezone_type: 3, timezone: 'UTC' },
    items: lines.map((l) => ({
      id: l.id,
      name: l.name,
      type: l.type,
      product: { id: l.id, url: '', type: l.type },
      quantity: 1,
      amounts: { amount: money(l.price), total: money(l.price) },
    })),
  };
}

export function sampleThankYou(): ThankYouPageProps {
  const order = sampleOrder();
  return {
    // No id: the order components would fetch the sample's shipments by it.
    page: { slug: 'thank-you', id: '', title: 'شكرًا لطلبك (عينة)' } as ThankYouPageProps['page'],
    order: order as unknown as ThankYouPageProps['order'],
    preview: true,
    messages: [],
    items: lines.map((l) => ({ id: l.id, name: l.name, quantity: 1, price: money(l.price) })),
    is_pickable: false,
    created_at: new Date().toISOString(),
    loyalty_points: 0,
  };
}

export function sampleOrderPage(): OrderSinglePageProps {
  return {
    page: { slug: 'customer.orders.single', id: SAMPLE_ORDER_ID, title: 'تفاصيل الطلب NX-PREVIEW (عينة)' } as OrderSinglePageProps['page'],
    order: sampleOrder() as unknown as OrderSinglePageProps['order'],
    componentsOrder: null,
  };
}
