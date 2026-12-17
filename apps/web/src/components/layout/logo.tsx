import Link from 'next/link'

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <svg
        viewBox="0 0 24 24"
        className="h-7 w-7 transition-transform duration-500 group-hover:rotate-[30deg]"
        fill="none"
        strokeWidth={1.6}
        aria-hidden
      >
        <defs>
          <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="hsl(var(--primary))" />
            <stop offset="1" stopColor="hsl(var(--brand))" />
          </linearGradient>
        </defs>
        <g stroke="url(#logo-gradient)" strokeLinejoin="round">
          <path d="M12 2.75 20 7.25v9.5l-8 4.5-8-4.5v-9.5z" />
          <path d="m4 7.25 8 4.5 8-4.5M12 11.75v9.5" />
        </g>
        <circle cx="12" cy="11.75" r="1.6" fill="hsl(var(--brand))" />
      </svg>
      <span className="text-[15px] font-semibold tracking-tight">
        Veri<span className="text-gradient">Chain</span>
      </span>
    </Link>
  )
}
