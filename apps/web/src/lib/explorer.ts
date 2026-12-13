const EXPLORER_URL = 'https://sepolia.etherscan.io'

export const explorer = {
  address: (address: string) => `${EXPLORER_URL}/address/${address}`,
  tx: (hash: string) => `${EXPLORER_URL}/tx/${hash}`,
  block: (blockNumber: number) => `${EXPLORER_URL}/block/${blockNumber}`,
}

export const REPOSITORY_URL = 'https://github.com/JoshFransix/verichain_nexus'
