import type {
  AuthSessionDTO,
  PaymentRequestResponseDTO,
  PoolDetailDTO,
  PoolSummaryDTO,
  ReceiptDTO,
} from '../../shared/types'

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }
  return data
}

export const api = {
  auth: {
    me: () => requestJson<AuthSessionDTO>('/api/auth/me'),
    nonce: (walletAddress: string) =>
      requestJson<{ nonce: string; message: string; expiresAt: string }>('/api/auth/nonce', {
        method: 'POST',
        body: JSON.stringify({ walletAddress }),
      }),
    verify: (payload: { walletAddress: string; nonce: string; signature: string }) =>
      requestJson<{ authenticated: boolean; walletAddress: string; token: string }>(
        '/api/auth/verify',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      ),
    logout: () =>
      requestJson<AuthSessionDTO>('/api/auth/logout', {
        method: 'POST',
      }),
  },

  pools: {
    list: (mine = false) =>
      requestJson<{ pools: PoolSummaryDTO[] }>(`/api/pools${mine ? '?mine=true' : ''}`),
    get: (idOrSlug: string) =>
      requestJson<PoolDetailDTO>(`/api/pools/${encodeURIComponent(idOrSlug)}`),
    create: (payload: {
      title: string
      subtitle?: string
      description?: string
      type: 'pool' | 'class'
      treasuryWallet: string
      token: 'SOL' | 'USDC'
      contributionNgn: number
      contributionToken?: number
      fxRateNgn?: number
      targetNgn?: number
      cycleLabel?: string
    }) =>
      requestJson<{ id: string; slug: string }>('/api/pools', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    addMember: (
      poolId: string,
      payload: {
        name: string
        walletAddress?: string
        phone?: string
        email?: string
        shareNgn?: number
        shareToken?: number
      },
    ) =>
      requestJson<{ id: string }>(`/api/pools/${encodeURIComponent(poolId)}/members`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    removeMember: (poolId: string, memberId: string) =>
      requestJson<{ ok: boolean }>(
        `/api/pools/${encodeURIComponent(poolId)}/members/${encodeURIComponent(memberId)}`,
        { method: 'DELETE' },
      ),
    addCycle: (poolId: string, payload: { label: string; targetNgn?: number }) =>
      requestJson<{ id: string }>(`/api/pools/${encodeURIComponent(poolId)}/cycles`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    addClass: (
      poolId: string,
      payload: {
        name: string
        description?: string
        feeNgn: number
        feeToken: number
        expectedCount?: number
        consentText?: string
        fields: Array<{
          fieldKey: string
          label: string
          fieldType: 'text' | 'email' | 'phone' | 'number'
          required: boolean
          isSensitive: boolean
          placeholder: string
        }>
      },
    ) =>
      requestJson<{ id: string }>(`/api/pools/${encodeURIComponent(poolId)}/classes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    uploadReceipt: (
      poolId: string,
      payload: {
        imageBase64?: string
        mimeType?: string
        filename?: string
        hintText?: string
      },
    ) =>
      requestJson<{ receipt: ReceiptDTO }>(`/api/pools/${encodeURIComponent(poolId)}/receipts`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    addExpense: (
      poolId: string,
      payload: {
        vendor: string
        amountNgn: number
        amountToken?: number
        category: string
        expenseDate: string
        notes?: string
        txSignature?: string
        receiptId?: string
        cycleId?: string
      },
    ) =>
      requestJson<{ id: string; verifiedOnChain: boolean; explorerUrl: string | null }>(
        `/api/pools/${encodeURIComponent(poolId)}/expenses`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      ),
  },

  payments: {
    request: (payload: {
      poolId: string
      classId?: string | null
      cycleId?: string | null
      memberId?: string | null
      payerName?: string
      payerData?: Record<string, string>
      consentGiven?: boolean
      amountNgn?: number
      amountToken?: number
    }) =>
      requestJson<PaymentRequestResponseDTO>('/api/payments/request', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    verify: (paymentId: string) =>
      requestJson<{
        verified: boolean
        status: string
        txSignature?: string
        explorerUrl?: string
        reason?: string
      }>(`/api/payments/${encodeURIComponent(paymentId)}/verify`, {
        method: 'POST',
      }),
    sweep: () =>
      requestJson<{ checked: number; confirmed: number }>('/api/payments/sweep', {
        method: 'POST',
      }),
  },
}
