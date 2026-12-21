import { randomBytes } from 'node:crypto'
import { and, desc, eq, or } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { maskEmail, maskPhone, maskRegNumber } from '../../../shared/preview-data.js'
import type {
  ClassDTO,
  ExpenseDTO,
  PaymentDTO,
  PoolDetailDTO,
  PoolSummaryDTO,
  PoolType,
  TokenSymbol,
} from '../../../shared/types.js'
import { getSessionFromContext, requireAdmin } from '../auth.js'
import { db } from '../db/index.js'
import {
  classes,
  classFields,
  cycles,
  expenses,
  members,
  payments,
  pools,
  receipts,
} from '../db/schema.js'
import { rateLimit } from '../rate-limit.js'
import { extractReceiptDetails } from '../receipt-ai.js'
import {
  buildBlinkUrl,
  buildSolanaPayUrl,
  explorerTxUrl,
  getOnChainBalance,
  isValidSolanaAddress,
  verifyTransactionOnChain,
} from '../solana.js'

const createPoolSchema = z.object({
  title: z.string().min(3).max(120),
  subtitle: z.string().max(160).optional().default(''),
  description: z.string().max(1000).optional().default(''),
  type: z.enum(['pool', 'class']).optional().default('pool'),
  treasuryWallet: z.string().refine(isValidSolanaAddress, 'Invalid Solana treasury wallet address'),
  token: z.enum(['SOL', 'USDC']).optional().default('USDC'),
  contributionNgn: z.coerce.number().int().min(0).default(0),
  contributionToken: z.coerce.number().min(0).default(0),
  fxRateNgn: z.coerce.number().positive().optional().default(1600),
  targetNgn: z.coerce.number().int().min(0).optional().default(0),
  cycleLabel: z.string().max(100).optional(),
})

const updatePoolSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  subtitle: z.string().max(160).optional(),
  description: z.string().max(1000).optional(),
  contributionNgn: z.coerce.number().int().min(0).optional(),
  contributionToken: z.coerce.number().min(0).optional(),
  targetNgn: z.coerce.number().int().min(0).optional(),
  carryOverNgn: z.coerce.number().int().min(0).optional(),
})

const createClassSchema = z.object({
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional().default(''),
  feeNgn: z.coerce.number().int().min(0),
  feeToken: z.coerce.number().positive(),
  expectedCount: z.coerce.number().int().min(0).optional().default(0),
  consentText: z.string().max(500).optional(),
  fields: z
    .array(
      z.object({
        fieldKey: z.string().min(1).max(40),
        label: z.string().min(1).max(80),
        fieldType: z.enum(['text', 'email', 'phone', 'number']).optional().default('text'),
        required: z.boolean().optional().default(false),
        isSensitive: z.boolean().optional().default(false),
        placeholder: z.string().max(100).optional().default(''),
      }),
    )
    .optional()
    .default([]),
})

const createMemberSchema = z.object({
  name: z.string().min(2).max(100),
  walletAddress: z
    .string()
    .optional()
    .nullable()
    .refine((v) => !v || isValidSolanaAddress(v), 'Invalid Solana wallet address'),
  phone: z.string().max(30).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  shareNgn: z.coerce.number().int().min(0).optional(),
  shareToken: z.coerce.number().min(0).optional(),
})

const createCycleSchema = z.object({
  label: z.string().min(2).max(100),
  targetNgn: z.coerce.number().int().min(0).optional().default(0),
})

const createExpenseSchema = z.object({
  vendor: z.string().min(2).max(120),
  amountNgn: z.coerce.number().int().positive(),
  amountToken: z.coerce.number().min(0).optional().default(0),
  category: z.string().min(1).max(60).optional().default('General'),
  expenseDate: z.string().min(4).max(32),
  notes: z.string().max(500).optional().default(''),
  txSignature: z.string().max(128).optional().nullable(),
  receiptId: z.string().optional().nullable(),
  cycleId: z.string().optional().nullable(),
})

const createReceiptSchema = z.object({
  imageBase64: z.string().max(6_000_000).optional(),
  mimeType: z.string().max(64).optional(),
  filename: z.string().max(120).optional(),
  hintText: z.string().max(300).optional(),
  manualVendor: z.string().max(120).optional(),
  manualAmountNgn: z.coerce.number().int().min(0).optional(),
  manualReceiptDate: z.string().max(32).optional(),
  manualCategory: z.string().max(60).optional(),
  manualNotes: z.string().max(500).optional(),
})

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  const suffix = randomBytes(3).toString('hex')
  return `${base || 'pool'}-${suffix}`
}

function maskPayerData(
  data: Record<string, string>,
  sensitiveKeys: Set<string>,
  viewerIsAdmin: boolean,
): Record<string, string> {
  if (viewerIsAdmin) return data
  const masked: Record<string, string> = {}
  for (const [key, value] of Object.entries(data)) {
    if (!value) {
      masked[key] = value
      continue
    }
    const lower = key.toLowerCase()
    if (lower.includes('phone')) {
      masked[key] = maskPhone(value)
    } else if (lower.includes('email')) {
      masked[key] = maskEmail(value)
    } else if (lower.includes('reg')) {
      masked[key] = maskRegNumber(value)
    } else if (sensitiveKeys.has(key)) {
      masked[key] = value.length <= 4 ? '••••' : `${value.slice(0, 2)}••••${value.slice(-2)}`
    } else {
      masked[key] = value
    }
  }
  return masked
}

export const poolRoutes = new Hono()

poolRoutes.get('/', async (c) => {
  const mineOnly = c.req.query('mine') === 'true'
  const session = getSessionFromContext(c)

  if (mineOnly && !session) {
    return c.json({ error: 'Authentication required' }, 401)
  }

  const rows =
    mineOnly && session
      ? await db
          .select()
          .from(pools)
          .where(eq(pools.adminWallet, session.walletAddress))
          .orderBy(desc(pools.createdAt))
      : await db.select().from(pools).orderBy(desc(pools.createdAt))

  const allPayments = await db.select().from(payments)
  const allExpenses = await db.select().from(expenses)

  const summaries: PoolSummaryDTO[] = rows.map((p) => {
    const poolPayments = allPayments.filter((pay) => pay.poolId === p.id)
    const paidPayments = poolPayments.filter((pay) => pay.status === 'PAID')
    const pendingPayments = poolPayments.filter((pay) => pay.status === 'PENDING')
    const poolExpenses = allExpenses.filter((exp) => exp.poolId === p.id)

    const token = (p.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol
    const solanaPayUrl = buildSolanaPayUrl({
      recipient: p.treasuryWallet,
      amountToken: p.contributionToken || 1,
      token,
      label: p.title,
      message: p.subtitle || p.title,
    })

    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      type: (p.type === 'class' ? 'class' : 'pool') as PoolType,
      treasuryWallet: p.treasuryWallet,
      adminWallet: p.adminWallet,
      token,
      contributionNgn: p.contributionNgn,
      contributionToken: p.contributionToken,
      fxRateNgn: p.fxRateNgn,
      targetNgn: p.targetNgn,
      carryOverNgn: p.carryOverNgn,
      isDemo: p.isDemo,
      paidCount: paidPayments.length,
      pendingCount: pendingPayments.length,
      totalCollectedNgn: paidPayments.reduce((sum, item) => sum + item.amountNgn, 0),
      totalCollectedToken: Number(
        paidPayments.reduce((sum, item) => sum + item.amountToken, 0).toFixed(4),
      ),
      totalExpensesNgn: poolExpenses.reduce((sum, item) => sum + item.amountNgn, 0),
      blinkUrl: buildBlinkUrl(`/api/actions/pay/${p.slug}`),
      solanaPayUrl,
      createdAt: p.createdAt.toISOString(),
    }
  })

  return c.json({ pools: summaries })
})

poolRoutes.post('/', requireAdmin, rateLimit({ max: 20, windowMs: 60_000 }), async (c) => {
  const walletAddress = c.get('walletAddress')
  const body = await c.req.json().catch(() => null)
  const parsed = createPoolSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid pool payload' }, 400)
  }

  const data = parsed.data
  const id = slugify(data.title)
  const contributionToken =
    data.contributionToken > 0
      ? data.contributionToken
      : data.contributionNgn > 0
        ? Number((data.contributionNgn / data.fxRateNgn).toFixed(data.token === 'SOL' ? 4 : 2))
        : 0

  await db.insert(pools).values({
    id,
    slug: id,
    title: data.title,
    subtitle: data.subtitle,
    description: data.description,
    type: data.type,
    treasuryWallet: data.treasuryWallet,
    adminWallet: walletAddress,
    token: data.token,
    contributionNgn: data.contributionNgn,
    contributionToken,
    fxRateNgn: data.fxRateNgn,
    targetNgn: data.targetNgn,
    isDemo: false,
  })

  if (data.type === 'pool') {
    await db.insert(cycles).values({
      id: `cyc-${randomBytes(6).toString('hex')}`,
      poolId: id,
      label: data.cycleLabel || 'Cycle 1',
      targetNgn: data.targetNgn,
      isActive: true,
    })
  }

  return c.json({ id, slug: id }, 201)
})

poolRoutes.get('/:idOrSlug', async (c) => {
  const idOrSlug = c.req.param('idOrSlug')
  const includeBalance = c.req.query('balance') !== 'false'
  const session = getSessionFromContext(c)

  const found = await db
    .select()
    .from(pools)
    .where(or(eq(pools.id, idOrSlug), eq(pools.slug, idOrSlug)))

  const pool = found[0]
  if (!pool) {
    return c.json({ error: 'Pool not found' }, 404)
  }

  const viewerIsAdmin = Boolean(session && session.walletAddress === pool.adminWallet)

  const [poolCycles, poolClasses, poolMembers, poolPayments, poolExpenses, poolReceipts, balance] =
    await Promise.all([
      db.select().from(cycles).where(eq(cycles.poolId, pool.id)).orderBy(desc(cycles.createdAt)),
      db.select().from(classes).where(eq(classes.poolId, pool.id)).orderBy(desc(classes.createdAt)),
      db.select().from(members).where(eq(members.poolId, pool.id)).orderBy(members.createdAt),
      db
        .select()
        .from(payments)
        .where(eq(payments.poolId, pool.id))
        .orderBy(desc(payments.createdAt)),
      db
        .select()
        .from(expenses)
        .where(eq(expenses.poolId, pool.id))
        .orderBy(desc(expenses.createdAt)),
      db.select().from(receipts).where(eq(receipts.poolId, pool.id)),
      includeBalance ? getOnChainBalance(pool.treasuryWallet) : Promise.resolve(null),
    ])

  const allFields = await db.select().from(classFields)
  const sensitiveKeys = new Set<string>()
  const classDtos: ClassDTO[] = poolClasses.map((cls) => {
    const fields = allFields
      .filter((f) => f.classId === cls.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((f) => {
        if (f.isSensitive) sensitiveKeys.add(f.fieldKey)
        return {
          id: f.id,
          classId: f.classId,
          fieldKey: f.fieldKey,
          label: f.label,
          fieldType: f.fieldType as 'text' | 'email' | 'phone' | 'number',
          required: f.required,
          isSensitive: f.isSensitive,
          placeholder: f.placeholder,
          sortOrder: f.sortOrder,
        }
      })
    return {
      id: cls.id,
      poolId: cls.poolId,
      name: cls.name,
      description: cls.description,
      feeNgn: cls.feeNgn,
      feeToken: cls.feeToken,
      expectedCount: cls.expectedCount,
      consentText: cls.consentText,
      fields,
    }
  })

  const receiptMap = new Map(poolReceipts.map((r) => [r.id, r]))

  const paymentDtos: PaymentDTO[] = poolPayments.map((pay) => ({
    id: pay.id,
    poolId: pay.poolId,
    classId: pay.classId,
    cycleId: pay.cycleId,
    memberId: pay.memberId,
    referenceKey: pay.referenceKey,
    payerName: pay.payerName,
    payerWallet: pay.payerWallet,
    payerData: maskPayerData(pay.payerData ?? {}, sensitiveKeys, viewerIsAdmin),
    consentGiven: pay.consentGiven,
    amountNgn: pay.amountNgn,
    amountToken: pay.amountToken,
    token: (pay.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol,
    status: pay.status as 'PENDING' | 'PAID' | 'FAILED',
    txSignature: pay.txSignature,
    explorerUrl: pay.txSignature ? explorerTxUrl(pay.txSignature) : null,
    paidAt: pay.paidAt ? pay.paidAt.toISOString() : null,
    createdAt: pay.createdAt.toISOString(),
  }))

  const expenseDtos: ExpenseDTO[] = poolExpenses.map((exp) => {
    const rcpt = exp.receiptId ? receiptMap.get(exp.receiptId) : null
    return {
      id: exp.id,
      poolId: exp.poolId,
      cycleId: exp.cycleId,
      receiptId: exp.receiptId,
      vendor: exp.vendor,
      amountNgn: exp.amountNgn,
      amountToken: exp.amountToken,
      category: exp.category,
      expenseDate: exp.expenseDate,
      notes: exp.notes,
      txSignature: exp.txSignature,
      explorerUrl: exp.txSignature ? explorerTxUrl(exp.txSignature) : null,
      verifiedOnChain: exp.verifiedOnChain,
      createdAt: exp.createdAt.toISOString(),
      receipt: rcpt
        ? {
            id: rcpt.id,
            poolId: rcpt.poolId,
            imageUrl: rcpt.imageUrl,
            vendor: rcpt.vendor,
            amountNgn: rcpt.amountNgn,
            receiptDate: rcpt.receiptDate,
            category: rcpt.category,
            notes: rcpt.notes,
            ocrConfidence: rcpt.ocrConfidence,
            extractionMethod: rcpt.extractionMethod as 'ai' | 'manual',
            createdAt: rcpt.createdAt.toISOString(),
          }
        : null,
    }
  })

  const paidPayments = paymentDtos.filter((p) => p.status === 'PAID')
  const pendingPayments = paymentDtos.filter((p) => p.status === 'PENDING')
  const token = (pool.token === 'SOL' ? 'SOL' : 'USDC') as TokenSymbol
  const cycleDtos = poolCycles.map((cyc) => ({
    id: cyc.id,
    poolId: cyc.poolId,
    label: cyc.label,
    startDate: cyc.startDate ? cyc.startDate.toISOString() : null,
    endDate: cyc.endDate ? cyc.endDate.toISOString() : null,
    targetNgn: cyc.targetNgn,
    isActive: cyc.isActive,
  }))

  const detail: PoolDetailDTO = {
    id: pool.id,
    slug: pool.slug,
    title: pool.title,
    subtitle: pool.subtitle,
    description: pool.description,
    type: (pool.type === 'class' ? 'class' : 'pool') as PoolType,
    treasuryWallet: pool.treasuryWallet,
    adminWallet: pool.adminWallet,
    token,
    contributionNgn: pool.contributionNgn,
    contributionToken: pool.contributionToken,
    fxRateNgn: pool.fxRateNgn,
    targetNgn: pool.targetNgn,
    carryOverNgn: pool.carryOverNgn,
    isDemo: pool.isDemo,
    paidCount: paidPayments.length,
    pendingCount: pendingPayments.length,
    totalCollectedNgn: paidPayments.reduce((sum, p) => sum + p.amountNgn, 0),
    totalCollectedToken: Number(
      paidPayments.reduce((sum, p) => sum + p.amountToken, 0).toFixed(4),
    ),
    totalExpensesNgn: expenseDtos.reduce((sum, e) => sum + e.amountNgn, 0),
    blinkUrl: buildBlinkUrl(`/api/actions/pay/${pool.slug}`),
    solanaPayUrl: buildSolanaPayUrl({
      recipient: pool.treasuryWallet,
      amountToken: pool.contributionToken || 1,
      token,
      label: pool.title,
      message: pool.subtitle || pool.title,
    }),
    createdAt: pool.createdAt.toISOString(),
    viewerIsAdmin,
    activeCycle: cycleDtos.find((cyc) => cyc.isActive) ?? cycleDtos[0] ?? null,
    cycles: cycleDtos,
    classes: classDtos,
    members: poolMembers.map((m) => ({
      id: m.id,
      poolId: m.poolId,
      name: m.name,
      walletAddress: m.walletAddress,
      phone: viewerIsAdmin ? m.phone : m.phone ? maskPhone(m.phone) : null,
      email: viewerIsAdmin ? m.email : m.email ? maskEmail(m.email) : null,
      shareNgn: m.shareNgn,
      shareToken: m.shareToken,
    })),
    payments: paymentDtos,
    expenses: expenseDtos,
    onChainBalance: balance,
  }

  return c.json(detail)
})

poolRoutes.patch('/:id', requireAdmin, rateLimit({ max: 30, windowMs: 60_000 }), async (c) => {
  const id = c.req.param('id')
  const walletAddress = c.get('walletAddress')
  const found = await db.select().from(pools).where(eq(pools.id, id))
  const pool = found[0]
  if (!pool) return c.json({ error: 'Pool not found' }, 404)
  if (pool.adminWallet !== walletAddress) {
    return c.json({ error: 'Only the pool admin can update this pool.' }, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = updatePoolSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid update payload' }, 400)
  }

  await db
    .update(pools)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(pools.id, id))

  return c.json({ ok: true, id })
})

poolRoutes.post(
  '/:id/classes',
  requireAdmin,
  rateLimit({ max: 30, windowMs: 60_000 }),
  async (c) => {
    const poolId = c.req.param('id')
    const walletAddress = c.get('walletAddress')
    const found = await db.select().from(pools).where(eq(pools.id, poolId))
    const pool = found[0]
    if (!pool) return c.json({ error: 'Pool not found' }, 404)
    if (pool.adminWallet !== walletAddress) {
      return c.json({ error: 'Only the pool admin can add classes.' }, 403)
    }

    const body = await c.req.json().catch(() => null)
    const parsed = createClassSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid class payload' }, 400)
    }

    const classId = `cls-${randomBytes(6).toString('hex')}`
    await db.insert(classes).values({
      id: classId,
      poolId,
      name: parsed.data.name,
      description: parsed.data.description,
      feeNgn: parsed.data.feeNgn,
      feeToken: parsed.data.feeToken,
      expectedCount: parsed.data.expectedCount,
      consentText:
        parsed.data.consentText ??
        'I consent to share these details with the pool organizer so my payment can be verified and recorded.',
    })

    if (parsed.data.fields.length > 0) {
      await db.insert(classFields).values(
        parsed.data.fields.map((f, index) => ({
          id: `cf-${randomBytes(6).toString('hex')}`,
          classId,
          fieldKey: f.fieldKey,
          label: f.label,
          fieldType: f.fieldType,
          required: f.required,
          isSensitive: f.isSensitive,
          placeholder: f.placeholder,
          sortOrder: index,
        })),
      )
    }

    return c.json({ id: classId }, 201)
  },
)

poolRoutes.post(
  '/:id/members',
  requireAdmin,
  rateLimit({ max: 40, windowMs: 60_000 }),
  async (c) => {
    const poolId = c.req.param('id')
    const walletAddress = c.get('walletAddress')
    const found = await db.select().from(pools).where(eq(pools.id, poolId))
    const pool = found[0]
    if (!pool) return c.json({ error: 'Pool not found' }, 404)
    if (pool.adminWallet !== walletAddress) {
      return c.json({ error: 'Only the pool admin can add members.' }, 403)
    }

    const body = await c.req.json().catch(() => null)
    const parsed = createMemberSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid member payload' }, 400)
    }

    const memberId = `mem-${randomBytes(6).toString('hex')}`
    await db.insert(members).values({
      id: memberId,
      poolId,
      name: parsed.data.name,
      walletAddress: parsed.data.walletAddress || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      shareNgn: parsed.data.shareNgn ?? pool.contributionNgn,
      shareToken: parsed.data.shareToken ?? pool.contributionToken,
    })

    return c.json({ id: memberId }, 201)
  },
)

poolRoutes.delete('/:id/members/:memberId', requireAdmin, async (c) => {
  const poolId = c.req.param('id')
  const memberId = c.req.param('memberId')
  const walletAddress = c.get('walletAddress')
  const found = await db.select().from(pools).where(eq(pools.id, poolId))
  const pool = found[0]
  if (!pool) return c.json({ error: 'Pool not found' }, 404)
  if (pool.adminWallet !== walletAddress) {
    return c.json({ error: 'Only the pool admin can remove members.' }, 403)
  }

  await db.delete(members).where(and(eq(members.id, memberId), eq(members.poolId, poolId)))
  return c.json({ ok: true })
})

poolRoutes.post('/:id/cycles', requireAdmin, async (c) => {
  const poolId = c.req.param('id')
  const walletAddress = c.get('walletAddress')
  const found = await db.select().from(pools).where(eq(pools.id, poolId))
  const pool = found[0]
  if (!pool) return c.json({ error: 'Pool not found' }, 404)
  if (pool.adminWallet !== walletAddress) {
    return c.json({ error: 'Only the pool admin can add cycles.' }, 403)
  }

  const body = await c.req.json().catch(() => null)
  const parsed = createCycleSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid cycle payload' }, 400)
  }

  await db.update(cycles).set({ isActive: false }).where(eq(cycles.poolId, poolId))
  const cycleId = `cyc-${randomBytes(6).toString('hex')}`
  await db.insert(cycles).values({
    id: cycleId,
    poolId,
    label: parsed.data.label,
    targetNgn: parsed.data.targetNgn || pool.targetNgn,
    isActive: true,
  })

  return c.json({ id: cycleId }, 201)
})

poolRoutes.post(
  '/:id/receipts',
  requireAdmin,
  rateLimit({ max: 20, windowMs: 60_000 }),
  async (c) => {
    const poolId = c.req.param('id')
    const walletAddress = c.get('walletAddress')
    const found = await db.select().from(pools).where(eq(pools.id, poolId))
    const pool = found[0]
    if (!pool) return c.json({ error: 'Pool not found' }, 404)
    if (pool.adminWallet !== walletAddress) {
      return c.json({ error: 'Only the pool admin can upload receipts.' }, 403)
    }

    const body = await c.req.json().catch(() => null)
    const parsed = createReceiptSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid receipt payload' }, 400)
    }

    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp'])
    const rawMime = parsed.data.mimeType?.toLowerCase().trim()
    if (rawMime && !allowedMimes.has(rawMime)) {
      return c.json(
        { error: 'Unsupported image format. Only JPEG, PNG, and WebP receipts are allowed.' },
        400,
      )
    }

    if (parsed.data.imageBase64?.startsWith('data:')) {
      const match = parsed.data.imageBase64.match(/^data:([^;]+);base64,/i)
      if (!match || !allowedMimes.has(match[1]!.toLowerCase())) {
        return c.json(
          { error: 'Unsupported image data URL. Only JPEG, PNG, and WebP base64 images are allowed.' },
          400,
        )
      }
    }

    const safeMime = rawMime && allowedMimes.has(rawMime) ? rawMime : 'image/jpeg'

    const extracted = await extractReceiptDetails({
      imageBase64: parsed.data.imageBase64,
      mimeType: safeMime,
      filename: parsed.data.filename,
      hintText: parsed.data.hintText,
    })

    const receiptId = `rcpt-${randomBytes(6).toString('hex')}`
    const imageUrl = parsed.data.imageBase64
      ? parsed.data.imageBase64.startsWith('data:')
        ? parsed.data.imageBase64
        : `data:${safeMime};base64,${parsed.data.imageBase64}`
      : '/receipt-placeholder.svg'

    const record = {
      id: receiptId,
      poolId,
      imageUrl,
      vendor: parsed.data.manualVendor || extracted.vendor,
      amountNgn: parsed.data.manualAmountNgn ?? extracted.amountNgn,
      receiptDate: parsed.data.manualReceiptDate || extracted.receiptDate,
      category: parsed.data.manualCategory || extracted.category,
      notes: parsed.data.manualNotes || extracted.notes,
      ocrConfidence: extracted.ocrConfidence,
      extractionMethod: extracted.extractionMethod,
      rawResponse: extracted.rawResponse ?? null,
    }

    await db.insert(receipts).values(record)

    return c.json(
      {
        receipt: {
          ...record,
          createdAt: new Date().toISOString(),
        },
      },
      201,
    )
  },
)

poolRoutes.post(
  '/:id/expenses',
  requireAdmin,
  rateLimit({ max: 30, windowMs: 60_000 }),
  async (c) => {
    const poolId = c.req.param('id')
    const walletAddress = c.get('walletAddress')
    const found = await db.select().from(pools).where(eq(pools.id, poolId))
    const pool = found[0]
    if (!pool) return c.json({ error: 'Pool not found' }, 404)
    if (pool.adminWallet !== walletAddress) {
      return c.json({ error: 'Only the pool admin can record expenses.' }, 403)
    }

    const body = await c.req.json().catch(() => null)
    const parsed = createExpenseSchema.safeParse(body)
    if (!parsed.success) {
      return c.json({ error: parsed.error.issues[0]?.message ?? 'Invalid expense payload' }, 400)
    }

    if (parsed.data.receiptId) {
      const foundRcpt = await db
        .select({ id: receipts.id })
        .from(receipts)
        .where(and(eq(receipts.id, parsed.data.receiptId), eq(receipts.poolId, poolId)))
      if (foundRcpt.length === 0) {
        return c.json({ error: 'Receipt does not belong to this pool.' }, 400)
      }
    }

    if (parsed.data.cycleId) {
      const foundCycle = await db
        .select({ id: cycles.id })
        .from(cycles)
        .where(and(eq(cycles.id, parsed.data.cycleId), eq(cycles.poolId, poolId)))
      if (foundCycle.length === 0) {
        return c.json({ error: 'Cycle does not belong to this pool.' }, 400)
      }
    }

    const txSig = parsed.data.txSignature?.trim() || null
    const verifiedOnChain = txSig ? await verifyTransactionOnChain(txSig) : false
    const expenseId = `exp-${randomBytes(6).toString('hex')}`
    const amountToken =
      parsed.data.amountToken > 0
        ? parsed.data.amountToken
        : Number((parsed.data.amountNgn / pool.fxRateNgn).toFixed(pool.token === 'SOL' ? 4 : 2))

    await db.insert(expenses).values({
      id: expenseId,
      poolId,
      cycleId: parsed.data.cycleId ?? null,
      receiptId: parsed.data.receiptId ?? null,
      vendor: parsed.data.vendor,
      amountNgn: parsed.data.amountNgn,
      amountToken,
      category: parsed.data.category,
      expenseDate: parsed.data.expenseDate,
      notes: parsed.data.notes,
      txSignature: txSig,
      verifiedOnChain,
    })

    return c.json(
      {
        id: expenseId,
        verifiedOnChain,
        explorerUrl: txSig ? explorerTxUrl(txSig) : null,
      },
      201,
    )
  },
)
