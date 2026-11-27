import { useRef, useState } from 'react';
import { img } from '../format';
import { useLang } from '../lang';
import { ChevronLeft, ChevronRight } from './Icons';

interface PhotoCarouselProps {
  photos: string[];
  name: string;
  /** Load the first photo eagerly (above the fold). */
  eager?: boolean;
  className?: string;
}

/** Swipeable photo strip (CSS scroll-snap) with arrows and dots. */
export function PhotoCarousel({ photos, name, eager = false, className = '' }: PhotoCarouselProps) {
  const { t } = useLang();
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + photos.length) % photos.length;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className={`photos ${className}`}>
      <div
        ref={track}
        className="photos-track"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {photos.map((file, i) => (
          <img
            key={file}
            src={img(file)}
            alt={t('unit.photoAlt', { unit: name, n: i + 1 })}
            loading={eager && i === 0 ? 'eager' : 'lazy'}
            draggable={false}
          />
        ))}
      </div>
      {photos.length > 1 && (
        <>
          <button type="button" className="photos-arrow photos-prev" aria-label={t('unit.prevPhoto')} onClick={() => go(index - 1)}>
            <ChevronLeft />
          </button>
          <button type="button" className="photos-arrow photos-next" aria-label={t('unit.nextPhoto')} onClick={() => go(index + 1)}>
            <ChevronRight />
          </button>
          <div className="photos-dots" aria-hidden="true">
            {photos.map((file, i) => (
              <span key={file} className={i === index ? 'is-active' : undefined} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
