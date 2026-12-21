import { Keypair } from '@solana/web3.js'
import bs58 from 'bs58'
import nacl from 'tweetnacl'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../../api/_lib/app'
import { pgPool } from '../../api/_lib/db/index'
import { seedDatabase } from '../../api/_lib/db/seed'
import { setPaymentVerifierForTest } from '../../api/_lib/solana'

async function signInWithKeypair(kp: Keypair): Promise<string> {
  const walletAddress = kp.publicKey.toBase58()
  const nonceRes = await app.request('/api/auth/nonce', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ walletAddress }),
  })
  expect(nonceRes.status).toBe(200)
  const { nonce, message } = (await nonceRes.json()) as { nonce: string; message: string }

  const sigBytes = nacl.sign.detached(
    Uint8Array.from(Buffer.from(message, 'utf8')),
    Uint8Array.from(kp.secretKey),
  )
  const verifyRes = await app.request('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      walletAddress,
      nonce,
      signature: bs58.encode(sigBytes),
    }),
  })
  expect(verifyRes.status).toBe(200)
  const payload = (await verifyRes.json()) as { authenticated: boolean; token: string }
  expect(payload.authenticated).toBe(true)
  return payload.token
}

describe('Chippota Phase 2 Hono API', () => {
  beforeAll(async () => {
    await seedDatabase()
  })

  afterAll(async () => {
    setPaymentVerifierForTest(null)
    await pgPool.end()
  })

  it('returns health status and actions.json manifest', async () => {
    const response = await app.request('/api/health')
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      status: 'ok',
      service: 'chippota',
      phase: 2,
    })

    const actionsRes = await app.request('/actions.json')
    expect(actionsRes.status).toBe(200)
    const actionsBody = (await actionsRes.json()) as { rules: Array<{ pathPattern: string }> }
    expect(actionsBody.rules.length).toBeGreaterThan(0)
  })

  it('returns interactive preview pools', async () => {
    const response = await app.request('/api/pools/preview')
    expect(response.status).toBe(200)
    const payload = await response.json()
    expect(payload.demo).toBe(true)
    expect(payload.lodge.title).toMatch(/Lodge B/)
    expect(payload.tutorial.title).toMatch(/CSC 301/)
  })

  it('rejects unauthenticated pool creation', async () => {
    const res = await app.request('/api/pools', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Unauthorized Pool',
        treasuryWallet: Keypair.generate().publicKey.toBase58(),
      }),
    })
    expect(res.status).toBe(401)
  })

  it('runs full pool, class, Solana Pay, Blink, mocked-RPC verify, privacy, and expense flow', async () => {
    const adminKp = Keypair.generate()
    const otherKp = Keypair.generate()
    const adminToken = await signInWithKeypair(adminKp)
    const otherToken = await signInWithKeypair(otherKp)

    // 1. Create pool
    const createRes = await app.request('/api/pools', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        title: 'Vitest Solar Fuel Pool',
        subtitle: 'UniUyo Test Lodge',
        type: 'class',
        treasuryWallet: adminKp.publicKey.toBase58(),
        token: 'USDC',
        contributionNgn: 5000,
        contributionToken: 3.12,
        targetNgn: 50000,
      }),
    })
    expect(createRes.status).toBe(201)
    const { id: poolId } = (await createRes.json()) as { id: string }

    // 2. Non-owner cannot add a class
    const forbiddenRes = await app.request(`/api/pools/${poolId}/classes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${otherToken}`,
      },
      body: JSON.stringify({
        name: 'Hijack Class',
        feeNgn: 1000,
        feeToken: 1,
      }),
    })
    expect(forbiddenRes.status).toBe(403)

    // 3. Admin creates a paid class with custom sensitive fields
    const classRes = await app.request(`/api/pools/${poolId}/classes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'CSC 401 Lab Fee',
        feeNgn: 5000,
        feeToken: 3.12,
        expectedCount: 10,
        fields: [
          {
            fieldKey: 'registrationNumber',
            label: 'Registration Number',
            fieldType: 'text',
            required: true,
            isSensitive: true,
            placeholder: '21/EG/CO/014',
          },
          {
            fieldKey: 'fullName',
            label: 'Full Name',
            fieldType: 'text',
            required: true,
            isSensitive: false,
            placeholder: 'Adaeze Okon',
          },
          {
            fieldKey: 'phone',
            label: 'Phone',
            fieldType: 'phone',
            required: false,
            isSensitive: true,
            placeholder: '08034412291',
          },
        ],
      }),
    })
    expect(classRes.status).toBe(201)
    const { id: classId } = (await classRes.json()) as { id: string }

    // 4. Reject payment request missing required field or consent
    const badPayRes = await app.request('/api/payments/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        poolId,
        classId,
        payerData: { fullName: 'Adaeze Okon' },
        consentGiven: false,
      }),
    })
    expect(badPayRes.status).toBe(400)

    // 5. Valid payment request generates Solana Pay URL, reference key, and Blink URL
    const payRes = await app.request('/api/payments/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        poolId,
        classId,
        payerData: {
          registrationNumber: '21/EG/CO/099',
          fullName: 'Adaeze Okon',
          phone: '08034412291',
        },
        consentGiven: true,
      }),
    })
    expect(payRes.status).toBe(201)
    const payBody = (await payRes.json()) as {
      payment: { id: string; referenceKey: string; status: string }
      solanaPayUrl: string
      blinkUrl: string
    }
    expect(payBody.payment.status).toBe('PENDING')
    expect(payBody.solanaPayUrl).toContain('solana:')
    expect(payBody.solanaPayUrl).toContain(payBody.payment.referenceKey)
    expect(payBody.blinkUrl).toContain('dial.to')

    // 6. Blink GET endpoint returns valid Solana Action metadata
    const blinkRes = await app.request(`/api/actions/pay/${payBody.payment.id}`)
    expect(blinkRes.status).toBe(200)
    const blinkJson = (await blinkRes.json()) as { type: string; title: string }
    expect(blinkJson.type).toBe('action')
    expect(blinkJson.title).toBe('Vitest Solar Fuel Pool')

    // 7. Mock on-chain verification and confirm payment flips to PAID
    setPaymentVerifierForTest(async ({ referenceKey }) => ({
      verified: true,
      signature: `mock-sig-${referenceKey.slice(0, 8)}`,
      payerWallet: otherKp.publicKey.toBase58(),
    }))

    const verifyRes = await app.request(`/api/payments/${payBody.payment.id}/verify`, {
      method: 'POST',
    })
    expect(verifyRes.status).toBe(200)
    const verifyJson = (await verifyRes.json()) as {
      verified: boolean
      status: string
      explorerUrl: string
    }
    expect(verifyJson.verified).toBe(true)
    expect(verifyJson.status).toBe('PAID')
    expect(verifyJson.explorerUrl).toContain('explorer.solana.com/tx/')

    // 8. Privacy masking: public viewer sees masked fields, admin sees raw fields
    const publicPoolRes = await app.request(`/api/pools/${poolId}?balance=false`)
    const publicPool = (await publicPoolRes.json()) as {
      viewerIsAdmin: boolean
      payments: Array<{ payerData: Record<string, string> }>
    }
    expect(publicPool.viewerIsAdmin).toBe(false)
    expect(publicPool.payments[0]?.payerData.registrationNumber).toBe('21/••/••/099')
    expect(publicPool.payments[0]?.payerData.phone).toBe('0803•••2291')

    const adminPoolRes = await app.request(`/api/pools/${poolId}?balance=false`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    const adminPool = (await adminPoolRes.json()) as {
      viewerIsAdmin: boolean
      payments: Array<{ payerData: Record<string, string> }>
    }
    expect(adminPool.viewerIsAdmin).toBe(true)
    expect(adminPool.payments[0]?.payerData.registrationNumber).toBe('21/EG/CO/099')
    expect(adminPool.payments[0]?.payerData.phone).toBe('08034412291')

    // 9. Receipt capture (manual fallback) + Expense logging
    const rcptRes = await app.request(`/api/pools/${poolId}/receipts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        manualVendor: 'TotalEnergies Uyo',
        manualAmountNgn: 15000,
        manualCategory: 'Generator fuel',
      }),
    })
    expect(rcptRes.status).toBe(201)
    const { receipt } = (await rcptRes.json()) as { receipt: { id: string } }

    const expRes = await app.request(`/api/pools/${poolId}/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        vendor: 'TotalEnergies Uyo',
        amountNgn: 15000,
        category: 'Generator fuel',
        expenseDate: '2026-12-21',
        notes: '17L PMS',
        receiptId: receipt.id,
      }),
    })
    expect(expRes.status).toBe(201)

    // 10. Security hardening checks: reject SVG receipt upload, anonymous sweep, and untrusted CORS
    const svgRes = await app.request(`/api/pools/${poolId}/receipts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        mimeType: 'image/svg+xml',
        imageBase64: 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==',
      }),
    })
    expect(svgRes.status).toBe(400)

    const anonSweepRes = await app.request('/api/payments/sweep', { method: 'POST' })
    expect(anonSweepRes.status).toBe(401)

    const corsRes = await app.request('/api/health', {
      headers: { Origin: 'https://evil.example.com' },
    })
    expect(corsRes.headers.get('access-control-allow-origin')).not.toBe('https://evil.example.com')
  })
})
