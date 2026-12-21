import { randomBytes, timingSafeEqual } from 'node:crypto'
import { eq, or } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import type { PaymentDTO, PaymentRequestResponseDTO, TokenSymbol } from '../../../shared/types.js'
import { getSessionFromContext } from '../auth.js'
import { db } from '../db/index.js'
import { classes, classFields, cycles, members, payments, pools } from '../db/schema.js'
import { env } from '../env.js'
import { rateLimit } from '../rate-limit.js'
import {
  buildBlinkUrl,
  buildSolanaPayUrl,
  explorerTxUrl,
  generateReferenceKey,
  verifyPaymentOnChain,
} from '../solana.js'

const requestPaymentSchema = z.object({
  poolId: z.string().min(1),
  classId: z.string().optional().nullable(),
  cycleId: z.string().optional().nullable(),
  memberId: z.string().optional().nullable(),
  payerName: z.string().min(1).max(120).optional().default(''),
  payerData: z.record(z.string(), z.string()).optional().default({}),
  consentGiven: z.boolean().optional().default(false),
  amountNgn: z.coerce.number().int().positive().optional(),
  amountToken: z.coerce.number().positive().optional(),
})

export const paymentRoutes = new Hono()

paymentRoutes.post('/request', rateLimit({ max: 40, windowMs: 60_000 }), async (c) => {
  const body = await c.req.json().catch(() => null)
  const parsed = requestPaymentSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid payment request' }, 400)
  }

  const data = parsed.data
  const foundPool = await db
    .select()
    .from(pools)
    .where(or(eq(pools.id, data.poolId), eq(pools.slug, data.poolId)))

  const pool = foundPool[0]
  if (!pool) {
    return c.json({ error: 'Pool not found' }, 404)
  }

  let amountNgn = data.amountNgn ?? pool.contributionNgn
  let amountToken = data.amountToken ?? pool.contributionToken
  let label = pool.title
  let payerName = data.payerName.trim()

  if (data.classId) {
    const foundClass = await db.select().from(classes).where(eq(classes.id, data.classId))
    const cls = foundClass[0]
    if (!cls || cls.poolId !== pool.id) {
      return c.json({ error: 'Class not found for this pool' }, 404)
    }
    amountNgn = data.amountNgn ?? cls.feeNgn
    amountToken = data.amountToken ?? cls.feeToken
    label = cls.name

    const fields = await db.select().from(classFields).where(eq(classFields.classId, cls.id))
    for (const field of fields) {
      if (field.required && !data.payerData[field.fieldKey]?.trim()) {
        return c.json({ error: `${field.label} is required.` }, 400)
      }
    }

    if (fields.length > 0 && !data.consentGiven) {
      return c.json({ error: 'Please accept the consent notice before proceeding.' }, 400)
    }

    if (!payerName) {
      payerName =
        data.payerData.fullName?.trim() ||
        data.payerData.name?.trim() ||
        Object.values(data.payerData)[0]?.trim() ||
        'Class Payer'
    }
  }

  if (data.memberId) {
    const foundMember = await db.select().from(members).where(eq(members.id, data.memberId))
    const member = foundMember[0]
    if (member && member.poolId === pool.id) {
      if (!payerName) payerName = member.name
      if (!data.amountNgn && member.shareNgn > 0) amountNgn = member.shareNgn
      if (!data.amountToken && member.shareToken > 0) amountToken = member.shareToken
    }
  }

  let cycleId = data.cycleId ?? null
  if (!cycleId) {
    const poolCycles = await db.select().from(cycles).where(eq(cycles.poolId, pool.id))
    cycleId = poolCycles.find((cyc) => cyc.isActive)?.id ?? poolCycles[0]?.id ?? null
  }

  const token = (pool.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol
  if (amountToken <= 0 && amountNgn > 0) {
    amountToken = Number((amountNgn / pool.fxRateNgn).toFixed(token === 'SOL' ? 4 : 2))
  }
  if (amountToken <= 0) {
    return c.json({ error: 'Payment amount must be greater than zero.' }, 400)
  }

  const paymentId = `pay-${randomBytes(8).toString('hex')}`
  const referenceKey = generateReferenceKey()

  await db.insert(payments).values({
    id: paymentId,
    poolId: pool.id,
    classId: data.classId ?? null,
    cycleId,
    memberId: data.memberId ?? null,
    referenceKey,
    payerName: payerName || 'Anonymous Contributor',
    payerData: data.payerData,
    consentGiven: data.consentGiven,
    amountNgn,
    amountToken,
    token,
    status: 'PENDING',
  })

  const solanaPayUrl = buildSolanaPayUrl({
    recipient: pool.treasuryWallet,
    amountToken,
    token,
    referenceKey,
    label,
    message: `${label} · ${payerName || 'Contribution'}`,
    memo: `chippota:${paymentId}`,
  })

  const blinkUrl = buildBlinkUrl(`/api/actions/pay/${paymentId}`)

  const paymentDto: PaymentDTO = {
    id: paymentId,
    poolId: pool.id,
    classId: data.classId ?? null,
    cycleId,
    memberId: data.memberId ?? null,
    referenceKey,
    payerName: payerName || 'Anonymous Contributor',
    payerWallet: null,
    payerData: data.payerData,
    consentGiven: data.consentGiven,
    amountNgn,
    amountToken,
    token,
    status: 'PENDING',
    txSignature: null,
    explorerUrl: null,
    paidAt: null,
    createdAt: new Date().toISOString(),
  }

  const response: PaymentRequestResponseDTO = {
    payment: paymentDto,
    solanaPayUrl,
    blinkUrl,
    recipient: pool.treasuryWallet,
    reference: referenceKey,
    amountToken,
    token,
  }

  return c.json(response, 201)
})

paymentRoutes.get('/:id', async (c) => {
  const id = c.req.param('id')
  const rows = await db.select().from(payments).where(eq(payments.id, id))
  const pay = rows[0]
  if (!pay) return c.json({ error: 'Payment not found' }, 404)

  return c.json({
    id: pay.id,
    poolId: pay.poolId,
    referenceKey: pay.referenceKey,
    payerName: pay.payerName,
    amountNgn: pay.amountNgn,
    amountToken: pay.amountToken,
    token: pay.token,
    status: pay.status,
    txSignature: pay.txSignature,
    explorerUrl: pay.txSignature ? explorerTxUrl(pay.txSignature) : null,
    paidAt: pay.paidAt ? pay.paidAt.toISOString() : null,
  })
})

paymentRoutes.post('/:id/verify', rateLimit({ max: 60, windowMs: 60_000 }), async (c) => {
  const id = c.req.param('id')
  const rows = await db.select().from(payments).where(eq(payments.id, id))
  const pay = rows[0]
  if (!pay) return c.json({ error: 'Payment not found' }, 404)

  if (pay.status === 'PAID' && pay.txSignature) {
    return c.json({
      verified: true,
      status: 'PAID',
      txSignature: pay.txSignature,
      explorerUrl: explorerTxUrl(pay.txSignature),
      paidAt: pay.paidAt?.toISOString() ?? null,
    })
  }

  const foundPool = await db.select().from(pools).where(eq(pools.id, pay.poolId))
  const pool = foundPool[0]
  if (!pool) return c.json({ error: 'Pool not found' }, 404)

  const result = await verifyPaymentOnChain({
    referenceKey: pay.referenceKey,
    recipient: pool.treasuryWallet,
    amountToken: pay.amountToken,
    token: (pay.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol,
  })

  if (!result.verified) {
    return c.json({
      verified: false,
      status: pay.status,
      reason: result.reason,
    })
  }

  const paidAt = new Date()
  await db
    .update(payments)
    .set({
      status: 'PAID',
      txSignature: result.signature,
      payerWallet: result.payerWallet ?? pay.payerWallet,
      paidAt,
    })
    .where(eq(payments.id, pay.id))

  return c.json({
    verified: true,
    status: 'PAID',
    txSignature: result.signature,
    explorerUrl: explorerTxUrl(result.signature),
    paidAt: paidAt.toISOString(),
  })
})

paymentRoutes.post('/sweep', rateLimit({ max: 10, windowMs: 60_000 }), async (c) => {
  const session = getSessionFromContext(c)
  let cronAuthorized = false

  if (env.cronSecret) {
    const auth = c.req.header('authorization') ?? ''
    const expected = `Bearer ${env.cronSecret}`
    const authBuf = Buffer.from(auth, 'utf8')
    const expectedBuf = Buffer.from(expected, 'utf8')
    if (authBuf.length === expectedBuf.length && timingSafeEqual(authBuf, expectedBuf)) {
      cronAuthorized = true
    }
  }

  if (!cronAuthorized && !session) {
    return c.json({ error: 'Authentication required to sweep pending payments.' }, 401)
  }

  const pending = await db.select().from(payments).where(eq(payments.status, 'PENDING'))
  let confirmed = 0

  for (const pay of pending.slice(0, 25)) {
    const foundPool = await db.select().from(pools).where(eq(pools.id, pay.poolId))
    const pool = foundPool[0]
    if (!pool) continue

    const result = await verifyPaymentOnChain({
      referenceKey: pay.referenceKey,
      recipient: pool.treasuryWallet,
      amountToken: pay.amountToken,
      token: (pay.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol,
    })

    if (result.verified) {
      await db
        .update(payments)
        .set({
          status: 'PAID',
          txSignature: result.signature,
          payerWallet: result.payerWallet ?? pay.payerWallet,
          paidAt: new Date(),
        })
        .where(eq(payments.id, pay.id))
      confirmed += 1
    }
  }

  return c.json({ checked: Math.min(pending.length, 25), confirmed })
})
