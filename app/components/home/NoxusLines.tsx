import { memo } from 'react';
import { useTranslation } from '@salla.sa/twilight-theme-engine/i18n';
import { LineLinks, usableLines, type LineItem } from '../noxus/LineLinks';

export interface NoxusLinesProps {
  data: {
    title?: string;
    lines?: LineItem[];
    position?: number;
    [key: string]: unknown;
  };
}

/**
 * "Shop by line": the store's product lines as large tiles, each with the
 * merchant's own picture when they set one (the theme ships no product art).
 */
export const NoxusLines = memo(function NoxusLines({ data }: NoxusLinesProps) {
  const { t } = useTranslation();
  if (!usableLines(data.lines).length) return null;
  const headingId = `nx-lines-${data.position ?? 0}`;
  const title = (typeof data.title === 'string' && data.title.trim()) || t('nx.lines.title', 'Shop by line');

  return (
    <section className="nx-lines-block container" aria-labelledby={headingId}>
      <h2 className="nx-section-title" id={headingId}>
        {title}
      </h2>
      <LineLinks items={data.lines ?? []} variant="grid" labelledBy={headingId} />
    </section>
  );
});
