import { randomBytes } from 'node:crypto'
import { ACTIONS_CORS_HEADERS } from '@solana/actions'
import { eq, or } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import type { TokenSymbol } from '../../../shared/types.js'
import { db } from '../db/index.js'
import { payments, pools } from '../db/schema.js'
import { env } from '../env.js'
import {
  buildSolanaActionTransferTx,
  generateReferenceKey,
  isValidSolanaAddress,
} from '../solana.js'

const actionPostSchema = z.object({
  account: z.string().refine(isValidSolanaAddress, 'Invalid Solana account public key'),
})

function withActionHeaders(headers: Record<string, string> = {}) {
  return {
    ...ACTIONS_CORS_HEADERS,
    'X-Action-Version': '2.1.3',
    'X-Blockchain-Ids': 'solana:EtWTRABZaYq6iMfeYKouRu166VU2xqa1', // Solana devnet CAIP-2
    ...headers,
  }
}

export const actionRoutes = new Hono()

actionRoutes.options('/*', (c) => {
  return c.body(null, 204, withActionHeaders())
})

actionRoutes.get('/pay/:id', async (c) => {
  const id = c.req.param('id')

  // Check if :id is a specific payment request first
  const payRows = await db.select().from(payments).where(eq(payments.id, id))
  const pay = payRows[0]
  if (pay) {
    const poolRows = await db.select().from(pools).where(eq(pools.id, pay.poolId))
    const pool = poolRows[0]
    if (!pool) return c.json({ error: 'Pool not found' }, 404, withActionHeaders())

    return c.json(
      {
        type: 'action',
        icon: `${env.publicAppUrl}/favicon.svg`,
        title: pool.title,
        description: `Pay ${pay.amountToken} ${pay.token} (₦${pay.amountNgn.toLocaleString('en-NG')}) for ${pay.payerName || 'your share'} on Solana ${env.solanaNetwork}.`,
        label: `Pay ${pay.amountToken} ${pay.token}`,
        disabled: pay.status === 'PAID',
      },
      200,
      withActionHeaders(),
    )
  }

  // Otherwise check if :id is a pool id or slug
  const poolRows = await db
    .select()
    .from(pools)
    .where(or(eq(pools.id, id), eq(pools.slug, id)))
  const pool = poolRows[0]
  if (!pool) {
    return c.json({ error: 'Pool or payment not found' }, 404, withActionHeaders())
  }

  return c.json(
    {
      type: 'action',
      icon: `${env.publicAppUrl}/favicon.svg`,
      title: pool.title,
      description:
        pool.description ||
        `Contribute ${pool.contributionToken} ${pool.token} (₦${pool.contributionNgn.toLocaleString('en-NG')}) to ${pool.title}.`,
      label: `Chip in ${pool.contributionToken} ${pool.token}`,
      links: {
        actions: [
          {
            label: `Pay ${pool.contributionToken} ${pool.token}`,
            href: `/api/actions/pay/${pool.slug}?name={name}`,
            parameters: [
              {
                name: 'name',
                label: 'Your full name (for the public ledger)',
                required: true,
              },
            ],
          },
        ],
      },
    },
    200,
    withActionHeaders(),
  )
})

actionRoutes.post('/pay/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json().catch(() => null)
  const parsed = actionPostSchema.safeParse(body)
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid account' },
      400,
      withActionHeaders(),
    )
  }

  const payerAccount = parsed.data.account

  // Resolve either existing payment or create a new payment for pool slug
  const payRows = await db.select().from(payments).where(eq(payments.id, id))
  let pay = payRows[0]
  let pool

  if (pay) {
    const poolRows = await db.select().from(pools).where(eq(pools.id, pay.poolId))
    pool = poolRows[0]
  } else {
    const poolRows = await db
      .select()
      .from(pools)
      .where(or(eq(pools.id, id), eq(pools.slug, id)))
    pool = poolRows[0]
    if (pool) {
      const payerName = c.req.query('name')?.trim() || `${payerAccount.slice(0, 4)}…${payerAccount.slice(-4)}`
      const paymentId = `pay-${randomBytes(8).toString('hex')}`
      const referenceKey = generateReferenceKey()
      const newPay = {
        id: paymentId,
        poolId: pool.id,
        classId: null,
        cycleId: null,
        memberId: null,
        referenceKey,
        payerName,
        payerWallet: payerAccount,
        payerData: {},
        consentGiven: true,
        amountNgn: pool.contributionNgn,
        amountToken: pool.contributionToken || 1,
        token: pool.token,
        status: 'PENDING',
        txSignature: null,
        paidAt: null,
        createdAt: new Date(),
      }
      await db.insert(payments).values(newPay)
      pay = newPay
    }
  }

  if (!pool || !pay) {
    return c.json({ error: 'Pool or payment not found' }, 404, withActionHeaders())
  }

  try {
    const transaction = await buildSolanaActionTransferTx({
      payer: payerAccount,
      recipient: pool.treasuryWallet,
      amountToken: pay.amountToken,
      token: (pay.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol,
      referenceKey: pay.referenceKey,
    })

    return c.json(
      {
        type: 'transaction',
        transaction,
        message: `Chippota: ${pay.amountToken} ${pay.token} to ${pool.title}`,
      },
      200,
      withActionHeaders(),
    )
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error
            ? err.message
            : 'Unable to construct Solana transaction. Check RPC and token balance.',
      },
      500,
      withActionHeaders(),
    )
  }
})
