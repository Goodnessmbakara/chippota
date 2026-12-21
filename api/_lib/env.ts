import 'dotenv/config'

export const env = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgresql://abba@localhost:5432/chippota',
  solanaNetwork: (process.env.SOLANA_NETWORK ?? 'devnet') as 'devnet' | 'mainnet-beta',
  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? 'https://api.devnet.solana.com',
  solanaUsdcMint:
    process.env.SOLANA_USDC_MINT ?? '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU',
  sessionSecret:
    process.env.SESSION_SECRET ?? 'chippota-dev-session-secret-change-in-production',
  publicAppUrl: (process.env.PUBLIC_APP_URL ?? 'http://localhost:5173').replace(/\/+$/, ''),
  aiGatewayApiKey: process.env.AI_GATEWAY_API_KEY ?? '',
  aiGatewayModel: process.env.AI_GATEWAY_MODEL ?? 'google/gemini-2.5-flash',
  blobReadWriteToken: process.env.BLOB_READ_WRITE_TOKEN ?? '',
  cronSecret: process.env.CRON_SECRET ?? '',
} as const
