import { explorer, REPOSITORY_URL } from '@/lib/explorer'
import { truncateAddress } from '@/lib/utils'

const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border/70">
      <div className="container flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          VeriChain Nexus. Agent registry on Sepolia.
          {contractAddress && (
            <>
              {' '}
              Contract{' '}
              <a
                href={explorer.address(contractAddress)}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-foreground/80 underline-offset-4 hover:underline"
              >
                {truncateAddress(contractAddress)}
              </a>
            </>
          )}
        </p>
        <a href={REPOSITORY_URL} target="_blank" rel="noreferrer" className="hover:text-foreground">
          Source on GitHub
        </a>
      </div>
    </footer>
  )
}
