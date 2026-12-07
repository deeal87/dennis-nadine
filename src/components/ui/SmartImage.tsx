import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { toSafeUrl } from '@/lib/url';
import { ImagePlaceholder } from './ImagePlaceholder';

interface SmartImageProps {
  src?: string;
  alt: string;
  /** Tailwind aspect class, reserves space to avoid layout shift. */
  aspect?: string;
  className?: string;
  /** Rendered when there is no image or it fails to load. */
  fallback?: ReactNode;
  /** Kept for call-site compatibility; the placeholder is typographic now. */
  fallbackEmoji?: string;
  eager?: boolean;
}

/**
 * Lazy image with fixed aspect ratio and graceful fallback. External images
 * never block rendering; broken URLs show an illustrated placeholder.
 */
export function SmartImage({ src, alt, aspect = 'aspect-[4/3]', className, fallback, eager }: SmartImageProps) {
  const safeSrc = toSafeUrl(src) ?? (src?.startsWith('data:image/') ? src : undefined);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const showImage = safeSrc && failedSrc !== safeSrc;

  return (
    <div className={cn('relative overflow-hidden bg-surface-2 [container-type:inline-size]', aspect, className)}>
      {showImage ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden />}
          <img
            src={safeSrc}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => setFailedSrc(safeSrc)}
            className={cn('absolute inset-0 size-full object-cover transition duration-500', loaded ? 'opacity-100' : 'opacity-0')}
          />
        </>
      ) : (
        (fallback ?? <ImagePlaceholder label={alt} />)
      )}
    </div>
  );
}
