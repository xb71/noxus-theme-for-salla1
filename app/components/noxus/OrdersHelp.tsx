import { Link } from '@salla.sa/twilight-theme-engine/common';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { useTheme } from '@salla.sa/twilight-theme-engine/hooks/useTheme';
import { settingUrl } from '../../lib/noxus';

/** Above the customer's orders list (`customer:orders.index.items.start`). */
export function OrdersHelp() {
  const { t } = useTranslation();
  const { settings } = useTheme();
  const supportUrl = settingUrl(settings, 'nx_support_url');
  return (
    <p className="nx-orders-help">
      {t('nx.orders.help', '')}{' '}
      {supportUrl && (
        <Link to={supportUrl} className="nx-next__link">
          {t('nx.guide.contact', 'Contact us')}
        </Link>
      )}
    </p>
  );
}
