import 'dotenv/config'

const isProduction = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (secret && secret.length >= 32) {
    return secret
  }
  if (isProduction) {
    throw new Error('SESSION_SECRET must be set to a strong secret (32+ chars) in production.')
  }
  return 'chippota-local-dev-only-session-secret-not-for-prod'
}

export const env = {
  isProduction,
  databaseUrl: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/chippota',
  solanaNetwork: (process.env.SOLANA_NETWORK ?? 'devnet') as 'devnet' | 'mainnet-beta',
  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com',
  solanaUsdcMint:
    process.env.SOLANA_USDC_MINT ?? '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  sessionSecret: getSessionSecret(),
  publicAppUrl: (process.env.PUBLIC_APP_URL ?? 'http://localhost:5173').replace(/\/+$/, ''),
  aiGatewayApiKey: process.env.AI_GATEWAY_API_KEY ?? '',
  vercelOidcToken: process.env.VERCEL_OIDC_TOKEN ?? '',
  aiGatewayModel: process.env.AI_GATEWAY_MODEL ?? 'google/gemini-2.5-flash',
  blobReadWriteToken: process.env.BLOB_READ_WRITE_TOKEN ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
} as const
