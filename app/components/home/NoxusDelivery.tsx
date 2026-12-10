import { memo, type ReactElement } from 'react';
import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

export interface NoxusDeliveryProps {
  data: {
    title?: string;
    show_code?: boolean;
    show_file?: boolean;
    show_physical?: boolean;
    code_text?: string;
    file_text?: string;
    physical_text?: string;
    payment_text?: string;
    activation_url?: string;
    faq_url?: string;
    contact_url?: string;
    position?: number;
    [key: string]: unknown;
  };
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

const ICONS: Record<string, ReactElement> = {
  code: (
    <path d="M7 7h10v10H7zM4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
  ),
  file: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" />,
  physical: (
    <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5zM4 8.5l8 4.5 8-4.5M12 13v7" />
  ),
  payment: (
    <path d="M4 7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10h16M8 15h3" />
  ),
};

/**
 * How an order reaches the customer, by what they buy. The default wording
 * only says what Salla documents (codes and files arrive once payment is
 * complete; shipping is picked at checkout; payment is on Salla's page); the
 * merchant can rewrite each line or hide the kinds they don't sell.
 */
export const NoxusDelivery = memo(function NoxusDelivery({ data }: NoxusDeliveryProps) {
  const { t } = useTranslation();
  const headingId = `nx-delivery-${data.position ?? 0}`;

  const items = [
    data.show_code !== false && {
      key: 'code',
      title: t('nx.delivery.code_title', 'Cards and codes'),
      body: text(data.code_text) ?? t('nx.delivery.code_body', ''),
    },
    data.show_file !== false && {
      key: 'file',
      title: t('nx.delivery.file_title', 'Mods and software'),
      body: text(data.file_text) ?? t('nx.delivery.file_body', ''),
    },
    data.show_physical !== false && {
      key: 'physical',
      title: t('nx.delivery.physical_title', 'Accessories'),
      body: text(data.physical_text) ?? t('nx.delivery.physical_body', ''),
    },
    {
      key: 'payment',
      title: t('nx.delivery.payment_title', 'Payment'),
      body: text(data.payment_text) ?? t('nx.delivery.payment_body', ''),
    },
  ].filter((item): item is { key: string; title: string; body: string } => Boolean(item));

  const links = [
    { url: text(data.activation_url), label: t('nx.guide.activation', 'Activation guide') },
    { url: text(data.faq_url), label: t('nx.guide.faq', 'FAQ') },
    { url: text(data.contact_url), label: t('nx.guide.contact', 'Contact us') },
  ].filter((l): l is { url: string; label: string } => Boolean(l.url));

  return (
    <section className="nx-delivery container" aria-labelledby={headingId}>
      <h2 className="nx-section-title" id={headingId}>
        {text(data.title) ?? t('nx.delivery.title', 'How your order reaches you')}
      </h2>
      <ul className="nx-delivery__list">
        {items.map((item) => (
          <li key={item.key} className="nx-delivery__item" data-kind={item.key}>
            <svg
              className="nx-delivery__icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {ICONS[item.key]}
            </svg>
            <h3 className="nx-delivery__title">{item.title}</h3>
            <p className="nx-delivery__body">{item.body}</p>
          </li>
        ))}
      </ul>
      {links.length > 0 && (
        <p className="nx-delivery__help">
          <span className="nx-delivery__help-label">{t('nx.guide.help', 'Need help?')}</span>
          {links.map((l) => (
            <Link key={l.url} to={l.url} className="nx-chip nx-chip--plain">
              {l.label}
            </Link>
          ))}
        </p>
      )}
    </section>
  );
});
