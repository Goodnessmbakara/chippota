export type PaymentStatus = 'PAID' | 'PENDING'

export type Contributor = {
  id: string
  name: string
  amountNgn: number
  status: PaymentStatus
  paidAt?: string
  signature?: string
  explorerUrl?: string
}

export type ReceiptOutflow = {
  vendor: string
  amountNgn: number
  date: string
  category: string
  ocrConfidence: number
  notes: string
  signature: string
  explorerUrl: string
}

export type LodgePoolPreview = {
  id: 'lodge-b-fuel'
  title: string
  subtitle: string
  cycleLabel: string
  contributionNgn: number
  balanceNgn: number
  balanceUsdc: number
  carryOverNgn: number
  fxNote: string
  targetNgn: number
  paidCount: number
  memberCount: number
  contributors: Contributor[]
  solanaPayUrl: string
  blinkUrl: string
  outflow: ReceiptOutflow
}

export type ClassPayer = {
  id: string
  registrationNumber: string
  fullName: string
  phone: string
  email: string
  status: PaymentStatus
  signature?: string
  explorerUrl?: string
}

export type ClassPoolPreview = {
  id: 'csc-301-tutorial'
  title: string
  subtitle: string
  feeNgn: number
  feeUsdc: number
  collectedNgn: number
  paidCount: number
  expectedCount: number
  blinkUrl: string
  solanaPayUrl: string
  formFields: Array<{
    key: string
    label: string
    required: boolean
    placeholder: string
  }>
  payers: ClassPayer[]
}

export type PreviewCatalog = {
  demo: true
  network: 'solana-devnet-preview'
  disclaimer: string
  lodge: LodgePoolPreview
  tutorial: ClassPoolPreview
}

const explorer = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=devnet`

export const previewCatalog: PreviewCatalog = {
  demo: true,
  network: 'solana-devnet-preview',
  disclaimer:
    'Interactive demo data for Phase 1. Figures, signatures, and OCR results are samples while the Solana devnet MVP is wired up in Phase 2.',
  lodge: {
    id: 'lodge-b-fuel',
    title: 'UniUyo Lodge B — Weekly Generator Fuel Pool',
    subtitle: 'Town Campus lodge · Week of 15–21 Dec 2026',
    cycleLabel: 'Week 51 · Generator fuel',
    contributionNgn: 12000,
    balanceNgn: 86400,
    balanceUsdc: 54,
    carryOverNgn: 14400,
    fxNote: 'Demo rate ₦1,600 / USDC',
    targetNgn: 96000,
    paidCount: 6,
    memberCount: 8,
    contributors: [
      {
        id: 'adaeze',
        name: 'Adaeze Okon',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '15 Dec, 08:14 WAT',
        signature: 'demo-lodge-b-adaeze-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-adaeze-fuel-pay'),
      },
      {
        id: 'chinedu',
        name: 'Chinedu Bassey',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '15 Dec, 09:02 WAT',
        signature: 'demo-lodge-b-chinedu-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-chinedu-fuel-pay'),
      },
      {
        id: 'fatima',
        name: 'Fatima Abdullahi',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '15 Dec, 11:41 WAT',
        signature: 'demo-lodge-b-fatima-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-fatima-fuel-pay'),
      },
      {
        id: 'ibrahim',
        name: 'Ibrahim Musa',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '16 Dec, 07:55 WAT',
        signature: 'demo-lodge-b-ibrahim-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-ibrahim-fuel-pay'),
      },
      {
        id: 'blessing',
        name: 'Blessing Etim',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '16 Dec, 18:20 WAT',
        signature: 'demo-lodge-b-blessing-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-blessing-fuel-pay'),
      },
      {
        id: 'samuel',
        name: 'Samuel Udo',
        amountNgn: 12000,
        status: 'PAID',
        paidAt: '17 Dec, 06:33 WAT',
        signature: 'demo-lodge-b-samuel-fuel-pay',
        explorerUrl: explorer('demo-lodge-b-samuel-fuel-pay'),
      },
      {
        id: 'chioma',
        name: 'Chioma Eze',
        amountNgn: 12000,
        status: 'PENDING',
      },
      {
        id: 'daniel',
        name: 'Daniel Akpan',
        amountNgn: 12000,
        status: 'PENDING',
      },
    ],
    solanaPayUrl:
      'solana:DemoLodgeBFuelPoolRecipient?amount=7.5&spl-token=DemoUsdcMint&label=Chippota%20Lodge%20B&message=Week%2051%20generator%20fuel',
    blinkUrl: 'https://dial.to/?action=solana-action:https://chippota.demo/api/actions/lodge-b-fuel',
    outflow: {
      vendor: 'NNPC Retail, Ikot Ekpene Road',
      amountNgn: 42500,
      date: '18 Dec 2026',
      category: 'Generator fuel',
      ocrConfidence: 0.96,
      notes: 'Receipt parsed by OCR · 48.2 litres PMS · pump 3',
      signature: 'demo-lodge-b-fuel-outflow',
      explorerUrl: explorer('demo-lodge-b-fuel-outflow'),
    },
  },
  tutorial: {
    id: 'csc-301-tutorial',
    title: 'CSC 301 Paid Tutorial Class',
    subtitle: 'Weekend revision · Faculty of Computing, UniUyo',
    feeNgn: 3500,
    feeUsdc: 2.19,
    collectedNgn: 24500,
    paidCount: 7,
    expectedCount: 12,
    blinkUrl: 'https://dial.to/?action=solana-action:https://chippota.demo/api/actions/csc-301',
    solanaPayUrl:
      'solana:DemoCsc301TutorialRecipient?amount=2.19&spl-token=DemoUsdcMint&label=CSC%20301%20Tutorial',
    formFields: [
      {
        key: 'registrationNumber',
        label: 'Registration Number',
        required: true,
        placeholder: '21/EG/CO/014',
      },
      {
        key: 'fullName',
        label: 'Full Name',
        required: true,
        placeholder: 'Ndifreke Udo',
      },
      {
        key: 'phone',
        label: 'Phone',
        required: false,
        placeholder: '0803 441 2291',
      },
      {
        key: 'email',
        label: 'Email',
        required: false,
        placeholder: 'ndifreke@uniuyo.edu.ng',
      },
    ],
    payers: [
      {
        id: 'ndifreke',
        registrationNumber: '21/EG/CO/014',
        fullName: 'Ndifreke Udo',
        phone: '08034412291',
        email: 'ndifreke.udo@uniuyo.edu.ng',
        status: 'PAID',
        signature: 'demo-csc-301-ndifreke-pay',
        explorerUrl: explorer('demo-csc-301-ndifreke-pay'),
      },
      {
        id: 'amina',
        registrationNumber: '21/EG/CO/088',
        fullName: 'Amina Yusuf',
        phone: '08126670914',
        email: 'amina.yusuf@uniuyo.edu.ng',
        status: 'PAID',
        signature: 'demo-csc-301-amina-pay',
        explorerUrl: explorer('demo-csc-301-amina-pay'),
      },
      {
        id: 'kelechi',
        registrationNumber: '22/EG/CO/031',
        fullName: 'Kelechi Nwosu',
        phone: '07035551820',
        email: 'kelechi.nwosu@uniuyo.edu.ng',
        status: 'PAID',
        signature: 'demo-csc-301-kelechi-pay',
        explorerUrl: explorer('demo-csc-301-kelechi-pay'),
      },
      {
        id: 'grace',
        registrationNumber: '21/EG/CO/052',
        fullName: 'Grace Effiong',
        phone: '09028883410',
        email: 'grace.effiong@uniuyo.edu.ng',
        status: 'PENDING',
      },
    ],
  },
}

export function maskPhone(phone: string) {
  if (phone.length < 7) return '••••'
  return `${phone.slice(0, 4)}•••${phone.slice(-4)}`
}

export function maskEmail(email: string) {
  const [user, domain] = email.split('@')
  if (!user || !domain) return '••••'
  return `${user.slice(0, 1)}•••@${domain}`
}

export function maskRegNumber(reg: string) {
  const parts = reg.split('/')
  if (parts.length < 4) return '••/••/••/•••'
  return `${parts[0]}/••/••/${parts[3]}`
}

export function formatNgn(amount: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount)
}
