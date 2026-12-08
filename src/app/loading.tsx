import { BrandMark } from '@/components/BrandMark';

export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center"
    >
      <div className="relative flex items-center justify-center">
        <span className="absolute h-12 w-12 animate-ping rounded-full bg-[#E11D48]/20 motion-reduce:animate-none" />
        <BrandMark className="relative h-9 w-9 animate-pulse motion-reduce:animate-none" />
      </div>
    </div>
  );
}
