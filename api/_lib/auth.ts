import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { PublicKey } from '@solana/web3.js'
import bs58 from 'bs58'
import { and, eq, gt, isNull } from 'drizzle-orm'
import type { Context, MiddlewareHandler } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import nacl from 'tweetnacl'
import { db } from './db/index.js'
import { authNonces } from './db/schema.js'
import { env } from './env.js'

const SESSION_COOKIE = 'chippota_session'
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days
const NONCE_TTL_MS = 10 * 60 * 1000 // 10 minutes

export type SessionPayload = {
  walletAddress: string
  exp: number
}

function signToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', env.sessionSecret).update(encoded).digest('base64url')
  return `${encoded}.${sig}`
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [encoded, sig] = parts
  if (!encoded || !sig) return null

  const expectedSig = createHmac('sha256', env.sessionSecret).update(encoded).digest('base64url')
  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload
    if (!parsed.walletAddress || typeof parsed.exp !== 'number') return null
    if (Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}

export function buildSiwsMessage(walletAddress: string, nonce: string): string {
  return [
    'Chippota wants you to sign in with your Solana account:',
    walletAddress,
    '',
    'Sign in as a pool admin to manage pools, classes, members, and expenses.',
    '',
    `Nonce: ${nonce}`,
    `Network: solana-${env.solanaNetwork}`,
  ].join('\n')
}

export async function createAuthNonce(walletAddress: string): Promise<{
  nonce: string
  message: string
  expiresAt: string
}> {
  // Validate wallet address
  new PublicKey(walletAddress)
  const id = randomBytes(12).toString('hex')
  const nonce = randomBytes(16).toString('hex')
  const expiresAt = new Date(Date.now() + NONCE_TTL_MS)

  await db.insert(authNonces).values({
    id,
    walletAddress,
    nonce,
    expiresAt,
  })

  return {
    nonce,
    message: buildSiwsMessage(walletAddress, nonce),
    expiresAt: expiresAt.toISOString(),
  }
}

export async function verifySiwsSignature(params: {
  walletAddress: string
  nonce: string
  signature: string
}): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const { walletAddress, nonce, signature } = params

  let pubkey: PublicKey
  try {
    pubkey = new PublicKey(walletAddress)
  } catch {
    return { ok: false, error: 'Invalid Solana wallet address.' }
  }

  const rows = await db
    .select()
    .from(authNonces)
    .where(
      and(
        eq(authNonces.walletAddress, walletAddress),
        eq(authNonces.nonce, nonce),
        isNull(authNonces.usedAt),
        gt(authNonces.expiresAt, new Date()),
      ),
    )

  const record = rows[0]
  if (!record) {
    return { ok: false, error: 'Nonce is invalid, expired, or already used.' }
  }

  const message = buildSiwsMessage(walletAddress, nonce)
  const messageBytes = Uint8Array.from(Buffer.from(message, 'utf8'))

  let sigBytes: Uint8Array
  try {
    sigBytes = Uint8Array.from(bs58.decode(signature))
  } catch {
    try {
      sigBytes = Uint8Array.from(Buffer.from(signature, 'base64'))
    } catch {
      return { ok: false, error: 'Invalid signature encoding.' }
    }
  }

  if (sigBytes.length !== 64) {
    return { ok: false, error: 'Signature must be 64 bytes.' }
  }

  const valid = nacl.sign.detached.verify(
    messageBytes,
    sigBytes,
    Uint8Array.from(pubkey.toBytes()),
  )
  if (!valid) {
    return { ok: false, error: 'Wallet signature verification failed.' }
  }

  await db
    .update(authNonces)
    .set({ usedAt: new Date() })
    .where(eq(authNonces.id, record.id))

  const token = signToken({
    walletAddress,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  })

  return { ok: true, token }
}

export function setSessionCookie(c: Context, token: string) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  })
}

export function clearSessionCookie(c: Context) {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
}

export function getSessionFromContext(c: Context): SessionPayload | null {
  const cookieToken = getCookie(c, SESSION_COOKIE)
  if (cookieToken) {
    const parsed = verifySessionToken(cookieToken)
    if (parsed) return parsed
  }

  const authHeader = c.req.header('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    return verifySessionToken(token)
  }

  return null
}

export const requireAdmin: MiddlewareHandler<{
  Variables: { walletAddress: string }
}> = async (c, next) => {
  const session = getSessionFromContext(c)
  if (!session) {
    return c.json({ error: 'Authentication required. Connect and sign with your Solana wallet.' }, 401)
  }
  c.set('walletAddress', session.walletAddress)
  await next()
}
