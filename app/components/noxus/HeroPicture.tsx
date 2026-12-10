import { preload } from 'react-dom';
import { getCdnImageSrcSet, getCdnImageUrl } from '@salla.sa/twilight-theme-engine/utils/cdn-image';
import manifest from '../../assets/hero/manifest.json';

/**
 * Bundled hero photo (see ASSET_LICENSES.md), built by tools/image-pipeline:
 * a full-frame "wide" set for landscape screens and a 4:5 "tall" crop for
 * portrait screens, in AVIF with a WebP fallback. The browser picks the
 * smallest file that covers the viewport. Width and height are on the <img>
 * so the box is reserved before the file arrives (no layout shift); it is the
 * page's LCP candidate, so it loads eagerly at high priority.
 */
const files = import.meta.glob<string>('../../assets/hero/*.{avif,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
});

type Format = 'avif' | 'webp';
type Variant = 'wide' | 'tall';
interface Entry {
  width: number;
  height: number;
  bytes: Partial<Record<Format, number>>;
}

const sets = manifest as unknown as Record<Variant, Entry[]>;

function url(variant: Variant, width: number, format: Format): string {
  return files[`../../assets/hero/hero-${variant}-${width}.${format}`] ?? '';
}

function srcSet(variant: Variant, format: Format): string {
  return sets[variant]
    .filter((v) => v.bytes[format])
    .map((v) => `${url(variant, v.width, format)} ${v.width}w`)
    .join(', ');
}

const TALL_QUERY = '(max-aspect-ratio: 1/1)';

/** The largest size a crop has in a format. */
function largest(variant: Variant, format: Format): Entry {
  const withFormat = sets[variant].filter((v) => v.bytes[format]);
  return withFormat[withFormat.length - 1] ?? sets[variant][0];
}

/** Widths Salla's CDN renders a merchant photo at: up to 4K for large screens. */
const CDN_WIDTHS = [960, 1280, 1920, 2560, 3840] as const;
/** A photo shown edge to edge: high quality, the CDN still picks AVIF or WebP. */
const CDN_QUALITY = 88;

export function HeroPicture({ src, alt }: { src?: string; alt: string }) {
  if (src) {
    // The merchant's own photo (the hero's image setting) replaces the bundled
    // one, served by Salla's CDN at the screen's size, up to 4K, at high quality.
    // React preloads this <img> by itself (it is not inside a <picture>).
    return (
      <img
        className="nx-hero__photo"
        src={getCdnImageUrl(src, { width: 1920, quality: CDN_QUALITY }) ?? src}
        srcSet={getCdnImageSrcSet(src, CDN_WIDTHS, { quality: CDN_QUALITY })}
        sizes="100vw"
        alt={alt}
        fetchPriority="high"
        decoding="async"
      />
    );
  }

  // The photo is the page's largest paint. React preloads a plain <img> by
  // itself but not one inside <picture>, so the two crops are announced at
  // the top of <head>, each for the screens that use it: a phone downloads
  // only the tall crop, a wide screen only the wide one (AVIF; a browser
  // without AVIF skips these and takes the WebP from <picture> as before).
  preload(url('tall', largest('tall', 'avif').width, 'avif'), {
    as: 'image',
    type: 'image/avif',
    imageSrcSet: srcSet('tall', 'avif'),
    imageSizes: '100vw',
    media: TALL_QUERY,
    fetchPriority: 'high',
  });
  preload(url('wide', largest('wide', 'avif').width, 'avif'), {
    as: 'image',
    type: 'image/avif',
    imageSrcSet: srcSet('wide', 'avif'),
    imageSizes: '100vw',
    media: `not all and ${TALL_QUERY}`,
    fetchPriority: 'high',
  });

  // Browsers without AVIF take the WebP crops; the <img> itself is the wide WebP.
  const fallback = largest('wide', 'webp');
  return (
    <picture className="nx-hero__picture">
      <source media={TALL_QUERY} type="image/avif" srcSet={srcSet('tall', 'avif')} sizes="100vw" />
      <source media={TALL_QUERY} type="image/webp" srcSet={srcSet('tall', 'webp')} sizes="100vw" />
      <source type="image/avif" srcSet={srcSet('wide', 'avif')} sizes="100vw" />
      <img
        className="nx-hero__photo"
        src={url('wide', fallback.width, 'webp')}
        srcSet={srcSet('wide', 'webp')}
        sizes="100vw"
        width={fallback.width}
        height={fallback.height}
        alt={alt}
        fetchPriority="high"
        decoding="async"
      />
    </picture>
  );
}
