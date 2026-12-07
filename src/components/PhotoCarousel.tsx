'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function PhotoCarousel({
  photos,
  onPhotoClick,
}: {
  photos: string[];
  onPhotoClick?: (index: number) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) return null;

  function scrollTo(next: number) {
    const clamped = Math.max(0, Math.min(photos.length - 1, next));
    setIndex(clamped);
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: 'smooth' });
    }
  }

  function handleScroll() {
    const el = scrollerRef.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  }

  return (
    <div className="group relative overflow-hidden rounded-xl border bg-muted">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) =>
          onPhotoClick ? (
            <button
              key={src}
              type="button"
              onClick={() => onPhotoClick(i)}
              className="h-64 w-full shrink-0 snap-center overflow-hidden sm:h-72"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local/remote mix, sizes unknown */}
              <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
            </button>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- local/remote mix, sizes unknown
            <img
              key={src}
              src={src}
              alt={`Photo ${i + 1}`}
              className="h-64 w-full shrink-0 snap-center object-cover sm:h-72"
            />
          ),
        )}
      </div>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 p-2 text-foreground shadow-sm transition-opacity hover:bg-background disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => scrollTo(index + 1)}
            disabled={index === photos.length - 1}
            aria-label="Next photo"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/90 p-2 text-foreground shadow-sm transition-opacity hover:bg-background disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
          <span className="absolute bottom-2 right-2 rounded-md bg-foreground/80 px-2 py-0.5 text-xs font-medium tabular-nums text-background">
            {index + 1} / {photos.length}
          </span>
        </>
      )}
    </div>
  );
}
