export type PoolType = 'pool' | 'class'
export type TokenSymbol = 'SOL' | 'USDC'
export type PaymentRecordStatus = 'PENDING' | 'PAID' | 'FAILED'

export type ClassFieldDTO = {
  id: string
  classId: string
  fieldKey: string
  label: string
  fieldType: 'text' | 'email' | 'phone' | 'number'
  required: boolean
  isSensitive: boolean
  placeholder: string
  sortOrder: number
}

export type ClassDTO = {
  id: string
  poolId: string
  name: string
  description: string
  feeNgn: number
  feeToken: number
  expectedCount: number
  consentText: string
  fields: ClassFieldDTO[]
}

export type MemberDTO = {
  id: string
  poolId: string
  name: string
  walletAddress: string | null
  phone: string | null
  email: string | null
  shareNgn: number
  shareToken: number
}

export type CycleDTO = {
  id: string
  poolId: string
  label: string
  startDate: string | null
  endDate: string | null
  targetNgn: number
  isActive: boolean
}

export type PaymentDTO = {
  id: string
  poolId: string
  classId: string | null
  cycleId: string | null
  memberId: string | null
  referenceKey: string
  payerName: string
  payerWallet: string | null
  payerData: Record<string, string>
  consentGiven: boolean
  amountNgn: number
  amountToken: number
  token: TokenSymbol
  status: PaymentRecordStatus
  txSignature: string | null
  explorerUrl: string | null
  paidAt: string | null
  createdAt: string
}

export type ReceiptDTO = {
  id: string
  poolId: string
  imageUrl: string
  vendor: string
  amountNgn: number
  receiptDate: string
  category: string
  notes: string
  ocrConfidence: number
  extractionMethod: 'ai' | 'manual'
  createdAt: string
}

export type ExpenseDTO = {
  id: string
  poolId: string
  cycleId: string | null
  receiptId: string | null
  vendor: string
  amountNgn: number
  amountToken: number
  category: string
  expenseDate: string
  notes: string
  txSignature: string | null
  explorerUrl: string | null
  verifiedOnChain: boolean
  createdAt: string
  receipt?: ReceiptDTO | null
}

export type OnChainBalanceDTO = {
  wallet: string
  sol: number
  usdc: number
  network: 'devnet' | 'mainnet-beta'
  fetchedAt: string
  error?: string
}

export type PoolSummaryDTO = {
  id: string
  slug: string
  title: string
  subtitle: string
  description: string
  type: PoolType
  treasuryWallet: string
  adminWallet: string
  token: TokenSymbol
  contributionNgn: number
  contributionToken: number
  fxRateNgn: number
  targetNgn: number
  carryOverNgn: number
  isDemo: boolean
  paidCount: number
  pendingCount: number
  totalCollectedNgn: number
  totalCollectedToken: number
  totalExpensesNgn: number
  blinkUrl: string
  solanaPayUrl: string
  createdAt: string
}

export type PoolDetailDTO = PoolSummaryDTO & {
  viewerIsAdmin: boolean
  activeCycle: CycleDTO | null
  cycles: CycleDTO[]
  classes: ClassDTO[]
  members: MemberDTO[]
  payments: PaymentDTO[]
  expenses: ExpenseDTO[]
  onChainBalance: OnChainBalanceDTO | null
}

export type PaymentRequestResponseDTO = {
  payment: PaymentDTO
  solanaPayUrl: string
  blinkUrl: string
  recipient: string
  reference: string
  amountToken: number
  token: TokenSymbol
}

export type AuthSessionDTO = {
  authenticated: boolean
  walletAddress: string | null
}
