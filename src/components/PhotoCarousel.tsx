'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function PhotoCarousel({ photos }: { photos: string[] }) {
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
    <div className="group relative overflow-hidden rounded-xl border bg-slate-100">
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element -- local/remote mix, sizes unknown
          <img
            key={src}
            src={src}
            alt={`Photo ${i + 1}`}
            className="h-64 w-full shrink-0 snap-center object-cover sm:h-72"
          />
        ))}
      </div>

      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-slate-900 shadow-md transition hover:bg-white disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollTo(index + 1)}
            disabled={index === photos.length - 1}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-1.5 text-slate-900 shadow-md transition hover:bg-white disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="absolute bottom-2.5 right-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-xs font-medium text-white">
            {index + 1} / {photos.length}
          </span>
        </>
      )}
    </div>
  );
}
