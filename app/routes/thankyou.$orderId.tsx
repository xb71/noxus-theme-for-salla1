import { useCallback } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ThankYou } from '@salla.sa/twilight-theme-engine/routes/thank-you';
import type { ThankYouPageProps } from '@salla.sa/twilight-theme-engine/routes/thank-you';
import { HookName } from '@salla.sa/twilight-theme-engine/hooks';
import { useHook } from '@salla.sa/twilight-theme-engine/hooks/useHook';
import { useUser } from '@salla.sa/twilight-theme-engine/hooks/useUser';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTwilight } from '@salla.sa/twilight-theme-engine/providers';
import { fmt } from '../lib/fmt';
import { withHead } from '@salla.sa/twilight-theme-engine/tanstack';
import { NextSteps } from '../components/noxus/NextSteps';
import { orderKinds } from '../lib/noxus';

/**
 * NOXUS fork of the thank-you route (Salla: "Fork a built-in route"). The
 * engine still loads the order and draws the page; NOXUS adds what happens
 * next for this order's product kinds, in the `thank-you:items.start` slot.
 *
 * Local preview only: `/thankyou/preview` shows a sample order (a card, a mod
 * and an accessory), since the engine's own sample works only on Salla's
 * preview host. Production builds drop that branch.
 */
export const Route = createFileRoute('/{-$locale}/thankyou/$orderId')({
  loader: async ({ params }): Promise<ThankYouPageProps> => {
    if (import.meta.env.DEV && params.orderId === 'preview') {
      const { sampleThankYou } = await import('../lib/devSampleOrder');
      return sampleThankYou();
    }
    return ThankYou.loader({ params: { orderId: params.orderId }, locale: params.locale });
  },
  head: withHead(ThankYou),
  component: ThankYouComponent,
});

function ThankYouComponent() {
  const data: ThankYouPageProps = Route.useLoaderData();
  const { t } = useTranslation();
  const { store } = useTwilight();
  const { isLoggedIn } = useUser();
  const order = data.order;
  const kinds = orderKinds(order?.items);
  const orderUrl = order && order.id && isLoggedIn ? `/account/orders/${order.id}` : undefined;

  const renderNext = useCallback(
    () => <NextSteps kinds={kinds} reference={order?.reference_id} orderUrl={orderUrl} context="thank-you" />,
    // `kinds` is derived from the order; the order is the dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [order, orderUrl]
  );
  useHook(HookName.THANK_YOU_ITEMS_START, renderNext, 60);

  // The store's own heading when it set one (Salla: order settings); otherwise
  // NOXUS wording instead of the platform default, which ends in an emoji.
  const title = data.thank_you_title || fmt(t('nx.thankyou.title', ''), { store: store?.name ?? '' }).trim();
  return <ThankYou.Component {...data} thank_you_title={title || undefined} />;
}
