import {
  createAssociatedTokenAccountInstruction,
  createTransferCheckedInstruction,
  getAssociatedTokenAddressSync,
} from '@solana/spl-token'
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from '@solana/web3.js'
import type { OnChainBalanceDTO, TokenSymbol } from '../../shared/types.js'
import { env } from './env.js'

let cachedConnection: Connection | null = null

export function getSolanaConnection(): Connection {
  if (!cachedConnection) {
    cachedConnection = new Connection(env.solanaRpcUrl, 'confirmed')
  }
  return cachedConnection
}

export function isValidSolanaAddress(value: string): boolean {
  try {
    new PublicKey(value)
    return true
  } catch {
    return false
  }
}

export function generateReferenceKey(): string {
  return Keypair.generate().publicKey.toBase58()
}

export function explorerTxUrl(signature: string): string {
  const cluster = env.solanaNetwork === 'mainnet-beta' ? '' : `?cluster=${env.solanaNetwork}`
  return `https://explorer.solana.com/tx/${signature}${cluster}`
}

export function buildSolanaPayUrl(params: {
  recipient: string
  amountToken: number
  token: TokenSymbol
  referenceKey?: string
  label?: string
  message?: string
  memo?: string
}): string {
  // Validate recipient and optional reference
  const recipient = new PublicKey(params.recipient).toBase58()
  const search = new URLSearchParams()

  if (params.amountToken > 0) {
    const formatted = Number(
      params.amountToken.toFixed(params.token === 'SOL' ? 6 : 2),
    ).toString()
    search.set('amount', formatted)
  }

  if (params.token === 'USDC') {
    search.set('spl-token', new PublicKey(env.solanaUsdcMint).toBase58())
  }

  if (params.referenceKey) {
    search.set('reference', new PublicKey(params.referenceKey).toBase58())
  }

  if (params.label) search.set('label', params.label)
  if (params.message) search.set('message', params.message)
  if (params.memo) search.set('memo', params.memo)

  const qs = search.toString()
  return qs ? `solana:${recipient}?${qs}` : `solana:${recipient}`
}

export function buildBlinkUrl(actionPath: string): string {
  const normalizedPath = actionPath.startsWith('/') ? actionPath : `/${actionPath}`
  const actionUrl = `${env.publicAppUrl}${normalizedPath}`
  return `https://dial.to/?action=solana-action:${encodeURIComponent(actionUrl)}`
}

export async function getOnChainBalance(walletAddress: string): Promise<OnChainBalanceDTO> {
  const fetchedAt = new Date().toISOString()
  try {
    const connection = getSolanaConnection()
    const pubkey = new PublicKey(walletAddress)
    const usdcMint = new PublicKey(env.solanaUsdcMint)

    const [lamports, tokenAccounts] = await Promise.all([
      Promise.race([
        connection.getBalance(pubkey, 'confirmed'),
        new Promise<number>((_, reject) =>
          setTimeout(() => reject(new Error('RPC timeout')), 4500),
        ),
      ]),
      Promise.race([
        connection.getParsedTokenAccountsByOwner(pubkey, { mint: usdcMint }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('RPC timeout')), 4500),
        ),
      ]),
    ])

    let usdc = 0
    for (const acc of tokenAccounts.value) {
      const uiAmount = acc.account.data.parsed?.info?.tokenAmount?.uiAmount
      if (typeof uiAmount === 'number') {
        usdc += uiAmount
      }
    }

    return {
      wallet: walletAddress,
      sol: Number((lamports / LAMPORTS_PER_SOL).toFixed(4)),
      usdc: Number(usdc.toFixed(2)),
      network: env.solanaNetwork,
      fetchedAt,
    }
  } catch (err) {
    return {
      wallet: walletAddress,
      sol: 0,
      usdc: 0,
      network: env.solanaNetwork,
      fetchedAt,
      error: err instanceof Error ? err.message : 'Unable to reach Solana RPC',
    }
  }
}

export type OnChainVerifyResult =
  | { verified: true; signature: string; payerWallet?: string }
  | { verified: false; reason: string }

export type PaymentVerifier = (params: {
  referenceKey: string
  recipient: string
  amountToken: number
  token: TokenSymbol
}) => Promise<OnChainVerifyResult>

const defaultPaymentVerifier: PaymentVerifier = async (params) => {
  try {
    const connection = getSolanaConnection()
    const reference = new PublicKey(params.referenceKey)
    const recipientPubkey = new PublicKey(params.recipient)

    const signatures = await connection.getSignaturesForAddress(
      reference,
      { limit: 5 },
      'confirmed',
    )

    const validSig = signatures.find((s) => !s.err)
    if (!validSig) {
      return { verified: false, reason: 'No confirmed transaction found for this reference yet.' }
    }

    const tx = await connection.getParsedTransaction(validSig.signature, {
      commitment: 'confirmed',
      maxSupportedTransactionVersion: 0,
    })

    if (!tx || !tx.meta || tx.meta.err) {
      return { verified: false, reason: 'Transaction not finalized or failed on-chain.' }
    }

    const accountKeys = tx.transaction.message.accountKeys
    const hasReference = accountKeys.some((k) => k.pubkey.equals(reference))
    if (!hasReference) {
      return { verified: false, reason: 'Reference key missing from transaction.' }
    }

    if (params.token === 'SOL') {
      const recipientIndex = accountKeys.findIndex((k) => k.pubkey.equals(recipientPubkey))
      if (recipientIndex < 0) {
        return { verified: false, reason: 'Recipient not found in transaction.' }
      }
      const pre = tx.meta.preBalances[recipientIndex] ?? 0
      const post = tx.meta.postBalances[recipientIndex] ?? 0
      const receivedSol = (post - pre) / LAMPORTS_PER_SOL
      if (receivedSol + 1e-6 < params.amountToken) {
        return {
          verified: false,
          reason: `Received ${receivedSol} SOL, expected at least ${params.amountToken} SOL.`,
        }
      }
    } else {
      const mintStr = env.solanaUsdcMint
      const preEntry = tx.meta.preTokenBalances?.find(
        (b) => b.owner === params.recipient && b.mint === mintStr,
      )
      const postEntry = tx.meta.postTokenBalances?.find(
        (b) => b.owner === params.recipient && b.mint === mintStr,
      )
      const preAmt = preEntry?.uiTokenAmount?.uiAmount ?? 0
      const postAmt = postEntry?.uiTokenAmount?.uiAmount ?? 0
      const receivedUsdc = postAmt - preAmt
      if (receivedUsdc + 1e-4 < params.amountToken) {
        return {
          verified: false,
          reason: `Received ${receivedUsdc} USDC, expected at least ${params.amountToken} USDC.`,
        }
      }
    }

    const firstSigner = accountKeys.find((k) => k.signer)
    return {
      verified: true,
      signature: validSig.signature,
      payerWallet: firstSigner?.pubkey.toBase58(),
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Transaction not found yet'
    return {
      verified: false,
      reason: message,
    }
  }
}

let activePaymentVerifier: PaymentVerifier = defaultPaymentVerifier

export function setPaymentVerifierForTest(verifier: PaymentVerifier | null) {
  activePaymentVerifier = verifier ?? defaultPaymentVerifier
}

export async function verifyPaymentOnChain(params: {
  referenceKey: string
  recipient: string
  amountToken: number
  token: TokenSymbol
}): Promise<OnChainVerifyResult> {
  return activePaymentVerifier(params)
}

export async function verifyTransactionOnChain(txSignature: string): Promise<boolean> {
  if (!txSignature || txSignature.startsWith('demo-')) return false
  try {
    const connection = getSolanaConnection()
    const tx = await Promise.race([
      connection.getParsedTransaction(txSignature, {
        commitment: 'confirmed',
        maxSupportedTransactionVersion: 0,
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), 4500)),
    ])
    return Boolean(tx && !tx.meta?.err)
  } catch {
    return false
  }
}

export async function buildSolanaActionTransferTx(params: {
  payer: string
  recipient: string
  amountToken: number
  token: TokenSymbol
  referenceKey: string
}): Promise<string> {
  const connection = getSolanaConnection()
  const payerPubkey = new PublicKey(params.payer)
  const recipientPubkey = new PublicKey(params.recipient)
  const referencePubkey = new PublicKey(params.referenceKey)

  const tx = new Transaction()

  if (params.token === 'SOL') {
    const lamports = Math.round(params.amountToken * LAMPORTS_PER_SOL)
    const ix = SystemProgram.transfer({
      fromPubkey: payerPubkey,
      toPubkey: recipientPubkey,
      lamports,
    })
    ix.keys.push({ pubkey: referencePubkey, isSigner: false, isWritable: false })
    tx.add(ix)
  } else {
    const mint = new PublicKey(env.solanaUsdcMint)
    const decimals = 6
    const amountRaw = BigInt(Math.round(params.amountToken * 10 ** decimals))
    const payerAta = getAssociatedTokenAddressSync(mint, payerPubkey)
    const recipientAta = getAssociatedTokenAddressSync(mint, recipientPubkey)

    const recipientAtaInfo = await connection.getAccountInfo(recipientAta)
    if (!recipientAtaInfo) {
      tx.add(
        createAssociatedTokenAccountInstruction(payerPubkey, recipientAta, recipientPubkey, mint),
      )
    }

    const ix = createTransferCheckedInstruction(
      payerAta,
      mint,
      recipientAta,
      payerPubkey,
      amountRaw,
      decimals,
    )
    ix.keys.push({ pubkey: referencePubkey, isSigner: false, isWritable: false })
    tx.add(ix)
  }

  const { blockhash } = await connection.getLatestBlockhash('confirmed')
  tx.recentBlockhash = blockhash
  tx.feePayer = payerPubkey

  return tx
    .serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    })
    .toString('base64')
}
