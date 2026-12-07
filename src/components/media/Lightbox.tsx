import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { IconButton } from '../ui/Button';
import { SmartImage } from '../ui/SmartImage';

interface LightboxProps {
  images: readonly string[];
  start: number;
  title: string;
  onClose: () => void;
}

/** Full-size photo viewer with previous/next (buttons, arrow keys, swipe). */
export function Lightbox({ images, start, title, onClose }: LightboxProps) {
  const [index, setIndex] = useState(start);
  const count = images.length;
  const go = (step: number) => setIndex((i) => (i + step + count) % count);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  const touchX = useRef(0);
  return (
    <Modal open onClose={onClose} title={`${title} · Foto ${index + 1} von ${count}`} size="xl">
      <div
        className="relative"
        onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? 0)}
        onTouchEnd={(e) => {
          const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        <SmartImage key={images[index]} src={images[index]} alt={`${title}, Foto ${index + 1}`} aspect="aspect-[4/3]" fit="contain" className="rounded-xl bg-black" eager />
        {count > 1 && (
          <>
            <IconButton icon={ChevronLeft} label="Vorheriges Foto" onClick={() => go(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-surface/90" />
            <IconButton icon={ChevronRight} label="Nächstes Foto" onClick={() => go(1)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-surface/90" />
          </>
        )}
      </div>
    </Modal>
  );
}
