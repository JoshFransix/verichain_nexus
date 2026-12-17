export function Aurora() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,black,transparent_75%)]" />
      <div style={{ opacity: 'var(--aurora-opacity)' }} className="absolute inset-0">
        <div className="absolute -left-[10%] -top-[20%] h-[60vmax] w-[60vmax] animate-drift rounded-full bg-[radial-gradient(circle,hsl(var(--primary)/0.35),transparent_60%)] blur-3xl" />
        <div className="absolute -right-[15%] top-[10%] h-[50vmax] w-[50vmax] animate-drift-slow rounded-full bg-[radial-gradient(circle,hsl(var(--brand)/0.25),transparent_60%)] blur-3xl" />
        <div className="absolute bottom-[-30%] left-[30%] h-[45vmax] w-[45vmax] animate-drift rounded-full bg-[radial-gradient(circle,hsl(300_90%_60%/0.14),transparent_60%)] blur-3xl [animation-delay:-12s]" />
      </div>
    </div>
  )
}
