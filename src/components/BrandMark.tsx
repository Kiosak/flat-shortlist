export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#E11D48" />
      <path
        d="M16 6.5C11.86 6.5 8.5 9.86 8.5 14C8.5 19.25 16 26 16 26C16 26 23.5 19.25 23.5 14C23.5 9.86 20.14 6.5 16 6.5Z"
        fill="white"
      />
      <path d="M16 10.5L12 13.8V17.5H14.5V15.2H17.5V17.5H20V13.8L16 10.5Z" fill="#E11D48" />
    </svg>
  );
}
