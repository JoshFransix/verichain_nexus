import Link from 'next/link'
import { ArrowRight, Github } from 'lucide-react'
import { NetworkStatus } from '@/components/home/network-status'
import { RecentAgents } from '@/components/home/recent-agents'
import { buttonVariants } from '@/components/ui/button'
import { REPOSITORY_URL } from '@/lib/explorer'

const PIPELINE = [
  {
    title: 'Register',
    tag: 'AgentRegistry.registerAgent',
    body: 'The owner wallet writes the endpoint, capabilities and a signer address to the contract on Sepolia.',
  },
  {
    title: 'Index',
    tag: 'indexer to Postgres',
    body: 'The indexer follows confirmed blocks, stores events and agent state, and rewinds itself after a reorg.',
  },
  {
    title: 'Invoke',
    tag: 'POST /api/agents/:id/invoke',
    body: 'Signed-in users send prompts through the gateway, which blocks private hosts, caps time and size, and records latency.',
  },
  {
    title: 'Verify',
    tag: 'EIP-712',
    body: 'The agent signs its response. Your browser recovers the signer and compares it with the address stored in the contract.',
  },
]

export default function HomePage() {
  return (
    <div className="space-y-14">
      <section className="relative isolate grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div
          aria-hidden
          className="bg-grid pointer-events-none absolute -inset-x-4 -top-10 bottom-0 -z-10 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]"
        />
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden />
            Live on Sepolia testnet
          </p>
          <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Verifiable AI agents, registered on-chain</h1>
          <p className="max-w-xl text-base text-muted-foreground md:text-lg">
            Owners publish agents to a smart contract. Anyone can browse the indexed registry, send a prompt through a rate-limited
            gateway, and check that the answer was signed by the key the owner registered.
          </p>
          <div className="flex flex-wrap items-center gap-3">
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
          </div>
        </div>
        <NetworkStatus />
      </section>

      <RecentAgents />

      <section aria-labelledby="pipeline-heading" className="space-y-5">
        <div>
          <h2 id="pipeline-heading" className="text-lg font-semibold tracking-tight">
            How a response is verified
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            The API is a convenience. The contract stays the source of truth for who an agent is and which key speaks for it.
          </p>
        </div>
        <ol className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-2 bg-card p-5">
              <span className="font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="font-medium">{step.title}</h3>
              <p className="text-sm text-muted-foreground">{step.body}</p>
              <code className="mt-auto w-fit rounded border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                {step.tag}
              </code>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
