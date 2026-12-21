import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const authNonces = pgTable('auth_nonces', {
  id: text('id').primaryKey(),
  walletAddress: text('wallet_address').notNull(),
  nonce: text('nonce').notNull().unique(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const pools = pgTable('pools', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  description: text('description').notNull().default(''),
  type: text('type').notNull().default('pool'), // 'pool' | 'class'
  treasuryWallet: text('treasury_wallet').notNull(),
  adminWallet: text('admin_wallet').notNull(),
  token: text('token').notNull().default('USDC'), // 'SOL' | 'USDC'
  contributionNgn: integer('contribution_ngn').notNull().default(0),
  contributionToken: doublePrecision('contribution_token').notNull().default(0),
  fxRateNgn: doublePrecision('fx_rate_ngn').notNull().default(1600),
  targetNgn: integer('target_ngn').notNull().default(0),
  carryOverNgn: integer('carry_over_ngn').notNull().default(0),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const classes = pgTable('classes', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  feeNgn: integer('fee_ngn').notNull().default(0),
  feeToken: doublePrecision('fee_token').notNull().default(0),
  expectedCount: integer('expected_count').notNull().default(0),
  consentText: text('consent_text')
    .notNull()
    .default(
      'I consent to share these details with the pool organizer so my payment can be verified and recorded.',
    ),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const classFields = pgTable('class_fields', {
  id: text('id').primaryKey(),
  classId: text('class_id')
    .notNull()
    .references(() => classes.id, { onDelete: 'cascade' }),
  fieldKey: text('field_key').notNull(),
  label: text('label').notNull(),
  fieldType: text('field_type').notNull().default('text'), // 'text' | 'email' | 'phone' | 'number'
  required: boolean('required').notNull().default(false),
  isSensitive: boolean('is_sensitive').notNull().default(false),
  placeholder: text('placeholder').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const members = pgTable('members', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  walletAddress: text('wallet_address'),
  phone: text('phone'),
  email: text('email'),
  shareNgn: integer('share_ngn').notNull().default(0),
  shareToken: doublePrecision('share_token').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const cycles = pgTable('cycles', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  targetNgn: integer('target_ngn').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  classId: text('class_id').references(() => classes.id, { onDelete: 'set null' }),
  cycleId: text('cycle_id').references(() => cycles.id, { onDelete: 'set null' }),
  memberId: text('member_id').references(() => members.id, { onDelete: 'set null' }),
  referenceKey: text('reference_key').notNull().unique(),
  payerName: text('payer_name').notNull().default(''),
  payerWallet: text('payer_wallet'),
  payerData: jsonb('payer_data').$type<Record<string, string>>().notNull().default({}),
  consentGiven: boolean('consent_given').notNull().default(false),
  amountNgn: integer('amount_ngn').notNull().default(0),
  amountToken: doublePrecision('amount_token').notNull().default(0),
  token: text('token').notNull().default('USDC'),
  status: text('status').notNull().default('PENDING'), // 'PENDING' | 'PAID' | 'FAILED'
  txSignature: text('tx_signature'),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const receipts = pgTable('receipts', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  imageUrl: text('image_url').notNull(),
  vendor: text('vendor').notNull().default(''),
  amountNgn: integer('amount_ngn').notNull().default(0),
  receiptDate: text('receipt_date').notNull().default(''),
  category: text('category').notNull().default(''),
  notes: text('notes').notNull().default(''),
  ocrConfidence: doublePrecision('ocr_confidence').notNull().default(0),
  extractionMethod: text('extraction_method').notNull().default('manual'),
  rawResponse: jsonb('raw_response'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const expenses = pgTable('expenses', {
  id: text('id').primaryKey(),
  poolId: text('pool_id')
    .notNull()
    .references(() => pools.id, { onDelete: 'cascade' }),
  cycleId: text('cycle_id').references(() => cycles.id, { onDelete: 'set null' }),
  receiptId: text('receipt_id').references(() => receipts.id, { onDelete: 'set null' }),
  vendor: text('vendor').notNull(),
  amountNgn: integer('amount_ngn').notNull(),
  amountToken: doublePrecision('amount_token').notNull().default(0),
  category: text('category').notNull().default('General'),
  expenseDate: text('expense_date').notNull(),
  notes: text('notes').notNull().default(''),
  txSignature: text('tx_signature'),
  verifiedOnChain: boolean('verified_on_chain').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
