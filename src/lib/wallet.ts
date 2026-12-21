import bs58 from 'bs58'
import nacl from 'tweetnacl'

type SolanaProvider = {
  isPhantom?: boolean
  isSolflare?: boolean
  publicKey?: { toBase58(): string }
  connect: () => Promise<{ publicKey: { toBase58(): string } }>
  signMessage: (
    message: Uint8Array,
    encoding?: string,
  ) => Promise<{ signature: Uint8Array } | Uint8Array>
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaProvider }
    solana?: SolanaProvider
    solflare?: SolanaProvider
  }
}

const LOCAL_KEYPAIR_STORAGE = 'chippota_devnet_keypair_v1'

export function detectBrowserWallet(): { name: string; provider: SolanaProvider } | null {
  if (typeof window === 'undefined') return null
  if (window.phantom?.solana) {
    return { name: 'Phantom', provider: window.phantom.solana }
  }
  if (window.solflare) {
    return { name: 'Solflare', provider: window.solflare }
  }
  if (window.solana) {
    return { name: 'Solana Wallet', provider: window.solana }
  }
  return null
}

function getOrCreateLocalKeypair(): nacl.SignKeyPair {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(LOCAL_KEYPAIR_STORAGE)
    if (saved) {
      try {
        const secret = bs58.decode(saved)
        if (secret.length === 64) {
          return nacl.sign.keyPair.fromSecretKey(secret)
        }
      } catch {
        // regenerate below
      }
    }
  }
  const pair = nacl.sign.keyPair()
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_KEYPAIR_STORAGE, bs58.encode(pair.secretKey))
  }
  return pair
}

export async function connectAndSignWithBrowserWallet(
  getMessage: (walletAddress: string) => Promise<{ nonce: string; message: string }>,
): Promise<{ walletAddress: string; nonce: string; signature: string }> {
  const detected = detectBrowserWallet()
  if (!detected) {
    throw new Error('No browser Solana wallet detected. Install Phantom/Solflare or use the Devnet Test Wallet.')
  }

  const res = await detected.provider.connect()
  const walletAddress = res.publicKey.toBase58()
  const { nonce, message } = await getMessage(walletAddress)
  const encoded = new TextEncoder().encode(message)
  const signed = await detected.provider.signMessage(encoded, 'utf8')
  const sigBytes = signed instanceof Uint8Array ? signed : signed.signature
  return {
    walletAddress,
    nonce,
    signature: bs58.encode(sigBytes),
  }
}

export async function signWithDevnetLocalWallet(
  getMessage: (walletAddress: string) => Promise<{ nonce: string; message: string }>,
): Promise<{ walletAddress: string; nonce: string; signature: string }> {
  const pair = getOrCreateLocalKeypair()
  const walletAddress = bs58.encode(pair.publicKey)
  const { nonce, message } = await getMessage(walletAddress)
  const encoded = new TextEncoder().encode(message)
  const sigBytes = nacl.sign.detached(encoded, pair.secretKey)
  return {
    walletAddress,
    nonce,
    signature: bs58.encode(sigBytes),
  }
}

export function shortAddress(address: string): string {
  if (address.length <= 12) return address
  return `${address.slice(0, 4)}…${address.slice(-4)}`
}
