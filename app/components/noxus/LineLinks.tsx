import { Link } from '@salla.sa/twilight-theme-engine/common';
import { getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import { blockLinkUrl } from '../../lib/blockLink';

/** One product line as the merchant entered it in a home block's collection. */
export interface LineItem {
  title?: string;
  caption?: string;
  url?: unknown;
  url__type?: unknown;
  image?: string | null;
}

function clean(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

/** Items with a title and somewhere to go; the rest are drafts and stay hidden. */
export function usableLines(items: LineItem[] | undefined) {
  return (items ?? [])
    .map((item) => ({
      title: clean(item.title),
      caption: clean(item.caption),
      url: blockLinkUrl(item),
      image: clean(item.image),
    }))
    .filter(
      (item): item is { title: string; caption: string | undefined; url: string; image: string | undefined } =>
        Boolean(item.title && item.url)
    );
}

/**
 * The store's product lines (cards, subscriptions, mods and software,
 * accessories, whatever the merchant sells) as plain links. `bar` is the row
 * along the hero's foot; `grid` is the larger tile layout of the lines block,
 * which also shows the merchant's line picture when there is one.
 */
export function LineLinks({
  items,
  variant,
  label,
  labelledBy,
}: {
  items: LineItem[];
  variant: 'bar' | 'grid';
  label?: string;
  labelledBy?: string;
}) {
  const lines = usableLines(items);
  if (!lines.length) return null;

  return (
    <nav className={`nx-lines nx-lines--${variant}`} aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}>
      <ul className="nx-lines__list" style={{ ['--nx-lines' as string]: Math.min(lines.length, 5) }}>
        {lines.map((line) => (
          <li key={`${line.url}-${line.title}`} className="nx-lines__item">
            <Link to={line.url} className="nx-line">
              {variant === 'grid' && line.image && (
                <span className="nx-line__media" aria-hidden="true">
                  <img
                    src={getCdnImageUrl(line.image, { width: 640 }) ?? line.image}
                    width="640"
                    height="400"
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                </span>
              )}
              <span className="nx-line__text">
                <span className="nx-line__title">{line.title}</span>
                {line.caption && <span className="nx-line__caption">{line.caption}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
