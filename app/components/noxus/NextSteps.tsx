import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { fmt } from '../../lib/fmt';
import { deliveryLine, settingUrl, type ProductKind } from '../../lib/noxus';

export interface NextStepsProps {
  /** Kinds in the order (`orderKinds`); empty when the order is not available. */
  kinds: ProductKind[];
  /** The order number the customer quotes to support. */
  reference?: string | number | null;
  /** The order's page in the account, on the thank-you page. */
  orderUrl?: string;
  /** Thank-you page or the order's own page: only the heading differs. */
  context: 'thank-you' | 'order';
}

/**
 * What happens next, for what this order holds: one line per product kind
 * (the same lines as the product page, so a promise is never made twice in two
 * wordings), the region reminder when the order has codes, and where to get
 * help with the order number. An order the page cannot read gets only the help
 * line, never a guess.
 */
export function NextSteps({ kinds, reference, orderUrl, context }: NextStepsProps) {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const supportUrl = settingUrl(settings, 'nx_support_url');

  const steps = kinds
    .map((kind) => ({
      kind,
      title: t(`nx.next.${kind}_title`, ''),
      body:
        deliveryLine(kind, settings, t(`nx.delivery.${kind}`, '')) ??
        // Shipped goods: the order page lists the shipment, so this is safe to say.
        (kind === 'physical' ? t('nx.next.physical_default', '') || null : null),
    }))
    .filter((s): s is { kind: ProductKind; title: string; body: string } => Boolean(s.title && s.body));

  if (!steps.length && !supportUrl && !orderUrl) return null;

  return (
    <section className="nx-next" aria-labelledby={`nx-next-${context}`}>
      <h2 className="nx-next__title" id={`nx-next-${context}`}>
        {context === 'thank-you'
          ? t('nx.next.title', 'What happens next')
          : t('nx.next.title_order', 'About this order')}
      </h2>
      {steps.length > 0 && (
        <ul className="nx-next__list">
          {steps.map((s) => (
            <li key={s.kind} className="nx-next__item" data-kind={s.kind}>
              <strong className="nx-next__kind">{s.title}</strong>
              <span>{s.body}</span>
              {s.kind === 'code' && <span className="nx-next__note">{t('nx.next.code_region', '')}</span>}
            </li>
          ))}
        </ul>
      )}
      <p className="nx-next__help">
        {reference
          ? fmt(t('nx.next.help_with_ref', '{ref}'), { ref: `#${reference}` })
          : t('nx.next.help', 'Need help with your order?')}{' '}
        {supportUrl && (
          <Link to={supportUrl} className="nx-next__link">
            {t('nx.guide.contact', 'Contact us')}
          </Link>
        )}
        {orderUrl && (
          <Link to={orderUrl} className="nx-next__link">
            {t('nx.next.view_order', 'View order details')}
          </Link>
        )}
      </p>
    </section>
  );
}
