import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { sepolia } from '@reown/appkit/networks'
import { cookieStorage, createStorage, http } from 'wagmi'

const projectId = process.env.NEXT_PUBLIC_REOWN_PROJECT_ID

if (!projectId) {
  throw new Error('NEXT_PUBLIC_REOWN_PROJECT_ID is missing. Create a project at https://cloud.reown.com')
}

export const reownProjectId = projectId
export const networks: [typeof sepolia] = [sepolia]

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks,
  ssr: true,
  storage: createStorage({ storage: cookieStorage }),
  transports: {
    [sepolia.id]: http(),
  },
})

export const config = wagmiAdapter.wagmiConfig
