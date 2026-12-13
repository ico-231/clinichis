import { cn } from '@/lib/cn'

/** Biểu trưng thương hiệu Medlira (chữ M bo mềm + chấm tâm) */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('h-[19px] w-[19px] shrink-0', className)}
    >
      <path d="M4.5 18.5V9.5c0-2.3 2.7-2.8 4.4-.6L12 13l3.1-4.1c1.7-2.2 4.4-1.7 4.4.6v9" />
      <circle cx="12" cy="6" r="1.9" fill="currentColor" stroke="none" />
    </svg>
  )
}
