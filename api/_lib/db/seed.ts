import 'dotenv/config'
import { Keypair } from '@solana/web3.js'
import { eq } from 'drizzle-orm'
import { db, pgPool } from './index.js'
import {
  classes,
  classFields,
  cycles,
  expenses,
  members,
  payments,
  pools,
  receipts,
} from './schema.js'

// Deterministic demo devnet treasury & admin wallets (valid Base58 Solana public keys)
const DEMO_ADMIN_WALLET = '9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin'
const DEMO_LODGE_TREASURY = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
const DEMO_CLASS_TREASURY = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'

function deterministicRef(seedNum: number): string {
  const seed = new Uint8Array(32)
  seed.fill(seedNum)
  return Keypair.fromSeed(seed).publicKey.toBase58()
}

export async function seedDatabase() {
  // 1. Seed Lodge B Fuel Pool (Demo)
  const existingLodge = await db.select().from(pools).where(eq(pools.slug, 'lodge-b-fuel'))
  if (existingLodge.length === 0) {
    await db.insert(pools).values({
      id: 'lodge-b-fuel',
      slug: 'lodge-b-fuel',
      title: 'UniUyo Lodge B — Weekly Generator Fuel Pool',
      subtitle: 'Town Campus lodge · Week of 15–21 Dec 2026',
      description:
        'Shared generator fuel pool for Lodge B tenants. Every inflow and fuel station receipt is published openly on Solana devnet.',
      type: 'pool',
      treasuryWallet: DEMO_LODGE_TREASURY,
      adminWallet: DEMO_ADMIN_WALLET,
      token: 'USDC',
      contributionNgn: 12000,
      contributionToken: 7.5,
      fxRateNgn: 1600,
      targetNgn: 96000,
      carryOverNgn: 14400,
      isDemo: true,
    })

    await db.insert(cycles).values({
      id: 'cycle-lodge-w51',
      poolId: 'lodge-b-fuel',
      label: 'Week 51 · Generator fuel',
      targetNgn: 96000,
      isActive: true,
    })

    const lodgeMembers = [
      { id: 'mem-adaeze', name: 'Adaeze Okon', paid: true, sig: 'demo-lodge-b-adaeze-fuel-pay' },
      { id: 'mem-chinedu', name: 'Chinedu Bassey', paid: true, sig: 'demo-lodge-b-chinedu-fuel-pay' },
      { id: 'mem-fatima', name: 'Fatima Abdullahi', paid: true, sig: 'demo-lodge-b-fatima-fuel-pay' },
      { id: 'mem-ibrahim', name: 'Ibrahim Musa', paid: true, sig: 'demo-lodge-b-ibrahim-fuel-pay' },
      { id: 'mem-blessing', name: 'Blessing Etim', paid: true, sig: 'demo-lodge-b-blessing-fuel-pay' },
      { id: 'mem-samuel', name: 'Samuel Udo', paid: true, sig: 'demo-lodge-b-samuel-fuel-pay' },
      { id: 'mem-chioma', name: 'Chioma Eze', paid: false, sig: null },
      { id: 'mem-daniel', name: 'Daniel Akpan', paid: false, sig: null },
    ]

    for (let i = 0; i < lodgeMembers.length; i++) {
      const m = lodgeMembers[i]!
      await db.insert(members).values({
        id: m.id,
        poolId: 'lodge-b-fuel',
        name: m.name,
        shareNgn: 12000,
        shareToken: 7.5,
      })

      await db.insert(payments).values({
        id: `pay-${m.id}`,
        poolId: 'lodge-b-fuel',
        cycleId: 'cycle-lodge-w51',
        memberId: m.id,
        referenceKey: deterministicRef(10 + i),
        payerName: m.name,
        payerData: {},
        consentGiven: true,
        amountNgn: 12000,
        amountToken: 7.5,
        token: 'USDC',
        status: m.paid ? 'PAID' : 'PENDING',
        txSignature: m.sig,
        paidAt: m.paid ? new Date(Date.now() - (8 - i) * 3600_000) : null,
      })
    }

    await db.insert(receipts).values({
      id: 'rcpt-lodge-fuel-1',
      poolId: 'lodge-b-fuel',
      imageUrl: '/receipt-placeholder.svg',
      vendor: 'NNPC Retail, Ikot Ekpene Road',
      amountNgn: 42500,
      receiptDate: '2026-12-18',
      category: 'Generator fuel',
      notes: 'Receipt parsed by OCR · 48.2 litres PMS · pump 3',
      ocrConfidence: 0.96,
      extractionMethod: 'ai',
    })

    await db.insert(expenses).values({
      id: 'exp-lodge-fuel-1',
      poolId: 'lodge-b-fuel',
      cycleId: 'cycle-lodge-w51',
      receiptId: 'rcpt-lodge-fuel-1',
      vendor: 'NNPC Retail, Ikot Ekpene Road',
      amountNgn: 42500,
      amountToken: 26.56,
      category: 'Generator fuel',
      expenseDate: '2026-12-18',
      notes: '48.2 litres PMS · pump 3',
      txSignature: 'demo-lodge-b-fuel-outflow',
      verifiedOnChain: false,
    })
  }

  // 2. Seed CSC 301 Paid Tutorial Class (Demo)
  const existingClass = await db.select().from(pools).where(eq(pools.slug, 'csc-301-tutorial'))
  if (existingClass.length === 0) {
    await db.insert(pools).values({
      id: 'csc-301-tutorial',
      slug: 'csc-301-tutorial',
      title: 'CSC 301 Paid Tutorial Class',
      subtitle: 'Weekend revision · Faculty of Computing, UniUyo',
      description:
        'Paid tutorial registration for CSC 301 Data Structures & Algorithms. Students submit their registration number and pay via Solana Pay or Blink.',
      type: 'class',
      treasuryWallet: DEMO_CLASS_TREASURY,
      adminWallet: DEMO_ADMIN_WALLET,
      token: 'USDC',
      contributionNgn: 3500,
      contributionToken: 2.19,
      fxRateNgn: 1600,
      targetNgn: 42000,
      carryOverNgn: 0,
      isDemo: true,
    })

    await db.insert(classes).values({
      id: 'cls-csc-301',
      poolId: 'csc-301-tutorial',
      name: 'CSC 301 Weekend Revision',
      description: 'Includes past questions pack and 3 weekend revision sessions.',
      feeNgn: 3500,
      feeToken: 2.19,
      expectedCount: 12,
      consentText:
        'I consent to share my registration number and contact details with the CSC 301 course rep for attendance verification.',
    })

    await db.insert(classFields).values([
      {
        id: 'cf-reg',
        classId: 'cls-csc-301',
        fieldKey: 'registrationNumber',
        label: 'Registration Number',
        fieldType: 'text',
        required: true,
        isSensitive: true,
        placeholder: '21/EG/CO/014',
        sortOrder: 0,
      },
      {
        id: 'cf-name',
        classId: 'cls-csc-301',
        fieldKey: 'fullName',
        label: 'Full Name',
        fieldType: 'text',
        required: true,
        isSensitive: false,
        placeholder: 'Ndifreke Udo',
        sortOrder: 1,
      },
      {
        id: 'cf-phone',
        classId: 'cls-csc-301',
        fieldKey: 'phone',
        label: 'Phone',
        fieldType: 'phone',
        required: false,
        isSensitive: true,
        placeholder: '0803 441 2291',
        sortOrder: 2,
      },
      {
        id: 'cf-email',
        classId: 'cls-csc-301',
        fieldKey: 'email',
        label: 'Email',
        fieldType: 'email',
        required: false,
        isSensitive: true,
        placeholder: 'ndifreke@uniuyo.edu.ng',
        sortOrder: 3,
      },
    ])

    const classPayers = [
      {
        id: 'pay-ndifreke',
        name: 'Ndifreke Udo',
        reg: '21/EG/CO/014',
        phone: '08034412291',
        email: 'ndifreke.udo@uniuyo.edu.ng',
        paid: true,
        sig: 'demo-csc-301-ndifreke-pay',
      },
      {
        id: 'pay-amina',
        name: 'Amina Yusuf',
        reg: '21/EG/CO/088',
        phone: '08126670914',
        email: 'amina.yusuf@uniuyo.edu.ng',
        paid: true,
        sig: 'demo-csc-301-amina-pay',
      },
      {
        id: 'pay-kelechi',
        name: 'Kelechi Nwosu',
        reg: '22/EG/CO/031',
        phone: '07035551820',
        email: 'kelechi.nwosu@uniuyo.edu.ng',
        paid: true,
        sig: 'demo-csc-301-kelechi-pay',
      },
      {
        id: 'pay-grace',
        name: 'Grace Effiong',
        reg: '21/EG/CO/052',
        phone: '09028883410',
        email: 'grace.effiong@uniuyo.edu.ng',
        paid: false,
        sig: null,
      },
    ]

    for (let i = 0; i < classPayers.length; i++) {
      const p = classPayers[i]!
      await db.insert(payments).values({
        id: p.id,
        poolId: 'csc-301-tutorial',
        classId: 'cls-csc-301',
        referenceKey: deterministicRef(30 + i),
        payerName: p.name,
        payerData: {
          registrationNumber: p.reg,
          fullName: p.name,
          phone: p.phone,
          email: p.email,
        },
        consentGiven: true,
        amountNgn: 3500,
        amountToken: 2.19,
        token: 'USDC',
        status: p.paid ? 'PAID' : 'PENDING',
        txSignature: p.sig,
        paidAt: p.paid ? new Date(Date.now() - (5 - i) * 3600_000) : null,
      })
    }
  }
}

const isMain = process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')
if (isMain) {
  seedDatabase()
    .then(async () => {
      console.log('Seeded Chippota database successfully.')
      await pgPool.end()
    })
    .catch(async (err) => {
      console.error('Failed to seed database:', err)
      await pgPool.end()
      process.exit(1)
    })
}
