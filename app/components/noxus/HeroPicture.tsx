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

export function HeroPicture({ src, alt }: { src?: string; alt: string }) {
  if (src) {
    // The merchant's own photo replaces the bundled one.
    return <img className="nx-hero__photo" src={src} alt={alt} fetchPriority="high" decoding="async" />;
  }

  const fallback = sets.wide[0];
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
