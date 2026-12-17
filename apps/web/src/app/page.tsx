import Link from 'next/link'
import { ArrowRight, Database, FileSignature, Github, Send, ShieldCheck } from 'lucide-react'
import { HeroVisual } from '@/components/home/hero-visual'
import { NetworkStatus } from '@/components/home/network-status'
import { RecentAgents } from '@/components/home/recent-agents'
import { buttonVariants } from '@/components/ui/button'
import { Reveal, Stagger, StaggerItem } from '@/components/ui/motion'
import { REPOSITORY_URL } from '@/lib/explorer'

const PIPELINE = [
  {
    icon: FileSignature,
    title: 'Register',
    tag: 'AgentRegistry.registerAgent',
    body: 'The owner wallet writes the endpoint, capabilities and a signer address to the contract on Sepolia.',
  },
  {
    icon: Database,
    title: 'Index',
    tag: 'indexer to Postgres',
    body: 'The indexer follows confirmed blocks, stores events and agent state, and rewinds itself after a reorg.',
  },
  {
    icon: Send,
    title: 'Invoke',
    tag: 'POST /api/agents/:id/invoke',
    body: 'Signed-in users send prompts through the gateway, which blocks private hosts, caps time and size, and records latency.',
  },
  {
    icon: ShieldCheck,
    title: 'Verify',
    tag: 'EIP-712',
    body: 'The agent signs its response. Your browser recovers the signer and compares it with the address stored in the contract.',
  },
]

export default function HomePage() {
  return (
    <div className="space-y-20 md:space-y-28">
      <section className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 lg:min-h-[calc(100vh-11rem)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-4">
        <Stagger className="order-2 min-w-0 space-y-7 lg:order-1" gap={0.09}>
          <StaggerItem>
            <p className="glass inline-flex items-center gap-2 rounded-full border border-border/70 px-3 py-1 font-mono text-xs text-muted-foreground">
              <span className="relative flex h-1.5 w-1.5" aria-hidden>
                <span className="absolute inset-0 animate-pulse-ring rounded-full bg-success" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              Live on Sepolia testnet
            </p>
          </StaggerItem>
          <StaggerItem>
            <h1 className="text-[2.6rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[4.25rem]">
              Verifiable AI agents, <span className="text-gradient">registered on-chain</span>
            </h1>
          </StaggerItem>
          <StaggerItem>
            <p className="max-w-xl text-base text-muted-foreground md:text-lg">
              Owners publish agents to a smart contract. Anyone can browse the indexed registry, send a prompt through a
              rate-limited gateway, and check that the answer was signed by the key the owner registered.
            </p>
          </StaggerItem>
          <StaggerItem className="flex flex-wrap items-center gap-3">
            <Link href="/agents" className={buttonVariants({ size: 'lg' })}>
              Browse agents
              <ArrowRight />
            </Link>
            <Link href="/agents/new" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
              Register an agent
            </Link>
            <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
              <Github />
              Source
            </a>
          </StaggerItem>
        </Stagger>
        <HeroVisual className="order-1 -mx-4 h-[320px] sm:h-[400px] lg:order-2 lg:mx-0 lg:h-[600px]" />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <Reveal>
          <NetworkStatus />
        </Reveal>
        <Reveal delay={0.08}>
          <RecentAgents />
        </Reveal>
      </div>

      <section aria-labelledby="pipeline-heading" className="space-y-8">
        <Reveal className="max-w-2xl space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Pipeline</p>
          <h2 id="pipeline-heading" className="text-3xl font-semibold tracking-tight md:text-4xl">
            How a response is verified
          </h2>
          <p className="text-muted-foreground">
            The API is a convenience. The contract stays the source of truth for who an agent is and which key speaks for it.
          </p>
        </Reveal>
        <Stagger className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.1}>
          <div
            aria-hidden
            className="absolute left-0 right-0 top-[2.15rem] hidden h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent lg:block"
          />
          {PIPELINE.map((step, i) => (
            <StaggerItem key={step.title} className="h-full">
              <article className="glass group relative flex h-full flex-col gap-3 rounded-lg border border-border/70 p-5 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-glow">
                <div className="flex items-center justify-between">
                  <span className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-primary/30 bg-background text-primary">
                    <step.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="font-medium">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.body}</p>
                <code className="mt-auto w-fit rounded border border-border/70 bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors group-hover:text-primary">
                  {step.tag}
                </code>
              </article>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  )
}
