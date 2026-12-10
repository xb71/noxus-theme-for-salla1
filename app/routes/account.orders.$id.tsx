import { useCallback } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { OrderSingle } from '@salla.sa/twilight-theme-engine/routes/account/orders';
import type { OrderSinglePageProps } from '@salla.sa/twilight-theme-engine/routes/account/orders';
import { HookName } from '@salla.sa/twilight-theme-engine/hooks';
import { useHook } from '@salla.sa/twilight-theme-engine/hooks/useHook';
import { CustomerPageSkeleton } from '@salla.sa/twilight-theme-engine/skeleton';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { NextSteps } from '../components/noxus/NextSteps';
import { orderKinds } from '../lib/noxus';

/**
 * NOXUS fork of the account order route (Salla: "Fork a built-in route"). The
 * engine loads the order with the customer's token and draws it; NOXUS adds,
 * in `customer:orders.single.details.start`, what to expect for this order's
 * product kinds and where to get help with its number.
 *
 * Local preview only: `/account/orders/preview` shows a sample order.
 */
export const Route = createFileRoute('/{-$locale}/account/orders/$id')({
  loader: async ({ params }): Promise<OrderSinglePageProps> => {
    if (import.meta.env.DEV && params.id === 'preview') {
      const { sampleOrderPage } = await import('../lib/devSampleOrder');
      return sampleOrderPage();
    }
    return OrderSingle.loader({ params: { id: params.id }, locale: params.locale });
  },
  head: withHead(OrderSingle),
  pendingComponent: () => <CustomerPageSkeleton />,
  component: OrderSingleComponent,
});

function OrderSingleComponent() {
  const data: OrderSinglePageProps = Route.useLoaderData();
  const order = data.order;

  const renderNext = useCallback(
    () => <NextSteps kinds={orderKinds(order?.items)} reference={order?.reference_id} context="order" />,
    [order]
  );
  useHook(HookName.CUSTOMER_ORDER_DETAILS_START, renderNext, 60);

  return <OrderSingle.Component {...data} />;
}
