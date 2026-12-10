import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';

/**
 * Development builds only (registered under import.meta.env.DEV). With the
 * sample catalogue on (`VITE_NX_SAMPLE=1`, set by the preview launcher) it says
 * the products are samples laid over Salla's demo store.
 */
export function PreviewLabel() {
  const { t } = useTranslation();
  const sample = import.meta.env.VITE_NX_SAMPLE === '1';
  return (
    <p className="nx-preview-label" role="note">
      {sample
        ? t('nx.preview.sample', 'Local preview: sample products, not real NOXUS stock or prices')
        : t('nx.preview.label', 'Local development preview, not the published store')}
    </p>
  );
}
