import Link from 'next/link'

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <svg viewBox="0 0 24 24" className="h-6 w-6 text-primary" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden>
        <path d="M12 2.75 20 7.25v9.5l-8 4.5-8-4.5v-9.5z" strokeLinejoin="round" />
        <path d="m4 7.25 8 4.5 8-4.5M12 11.75v9.5" strokeLinejoin="round" />
        <circle cx="12" cy="11.75" r="1.6" fill="currentColor" stroke="none" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">VeriChain</span>
    </Link>
  )
}
