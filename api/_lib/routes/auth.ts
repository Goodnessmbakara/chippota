import { Hono } from 'hono'
import { z } from 'zod'
import {
  clearSessionCookie,
  createAuthNonce,
  getSessionFromContext,
  setSessionCookie,
  verifySiwsSignature,
} from '../auth.js'
import { rateLimit } from '../rate-limit.js'
import { isValidSolanaAddress } from '../solana.js'

const nonceSchema = z.object({
  walletAddress: z.string().min(32).max(64).refine(isValidSolanaAddress, {
    message: 'Invalid Solana wallet address',
  }),
})

const verifySchema = z.object({
  walletAddress: z.string().min(32).max(64),
  nonce: z.string().min(8).max(128),
  signature: z.string().min(32).max(256),
})

export const authRoutes = new Hono()

authRoutes.get('/me', (c) => {
  const session = getSessionFromContext(c)
  return c.json({
    authenticated: Boolean(session),
    walletAddress: session?.walletAddress ?? null,
  })
})

authRoutes.post('/nonce', rateLimit({ max: 20, windowMs: 60_000 }), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = nonceSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, 400)
  }

  const result = await createAuthNonce(parsed.data.walletAddress)
  return c.json(result)
})

authRoutes.post('/verify', rateLimit({ max: 20, windowMs: 60_000 }), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = verifySchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, 400)
  }

  const result = await verifySiwsSignature(parsed.data)
  if (!result.ok) {
    return c.json({ error: result.error }, 401)
  }

  setSessionCookie(c, result.token)
  return c.json({
    authenticated: true,
    walletAddress: parsed.data.walletAddress,
    token: result.token,
  })
})

authRoutes.post('/logout', (c) => {
  clearSessionCookie(c)
  return c.json({ authenticated: false, walletAddress: null })
})
