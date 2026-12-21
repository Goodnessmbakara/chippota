import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wallet,
} from 'lucide-react'
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatNgn } from '../../shared/preview-data'
import type { PoolDetailDTO, PoolSummaryDTO, ReceiptDTO } from '../../shared/types'
import { AppNavbar } from '@/components/app/app-navbar'
import { CopyButton } from '@/components/landing/copy-button'
import { StatusBadge } from '@/components/landing/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/context/auth-context'
import { api } from '@/lib/api'
import { detectBrowserWallet, shortAddress } from '@/lib/wallet'

type DraftField = {
  fieldKey: string
  label: string
  fieldType: 'text' | 'email' | 'phone' | 'number'
  required: boolean
  isSensitive: boolean
  placeholder: string
}

const DEFAULT_CLASS_FIELDS: DraftField[] = [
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
    placeholder: 'Ndifreke Udo',
  },
  {
    fieldKey: 'phone',
    label: 'Phone',
    fieldType: 'phone',
    required: false,
    isSensitive: true,
    placeholder: '0803 441 2291',
  },
]

export function AdminAppPage() {
  const {
    authenticated,
    walletAddress,
    loading: authLoading,
    error: authError,
    signInWithBrowserWallet,
    signInWithDevnetWallet,
  } = useAuth()
  const browserWallet = detectBrowserWallet()

  const [pools, setPools] = useState<PoolSummaryDTO[]>([])
  const [selectedPoolId, setSelectedPoolId] = useState<string>('')
  const [selectedPool, setSelectedPool] = useState<PoolDetailDTO | null>(null)
  const [loadingPools, setLoadingPools] = useState(false)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)
  const [errorNotice, setErrorNotice] = useState<string | null>(null)

  // Create Pool form state
  const [newTitle, setNewTitle] = useState('')
  const [newSubtitle, setNewSubtitle] = useState('')
  const [newType, setNewType] = useState<'pool' | 'class'>('pool')
  const [newTreasury, setNewTreasury] = useState('')
  const [newToken, setNewToken] = useState<'USDC' | 'SOL'>('USDC')
  const [newContributionNgn, setNewContributionNgn] = useState('10000')
  const [newContributionToken, setNewContributionToken] = useState('6.25')
  const [newTargetNgn, setNewTargetNgn] = useState('80000')
  const [newCycleLabel, setNewCycleLabel] = useState('Week 1 · Shared Pool')
  const [creatingPool, setCreatingPool] = useState(false)

  // Add Member form state
  const [memberName, setMemberName] = useState('')
  const [memberPhone, setMemberPhone] = useState('')
  const [memberShareNgn, setMemberShareNgn] = useState('')

  // Add Class form state
  const [className, setClassName] = useState('')
  const [classFeeNgn, setClassFeeNgn] = useState('3500')
  const [classFeeToken, setClassFeeToken] = useState('2.19')
  const [classExpected] = useState('20')
  const [classFields, setClassFields] = useState<DraftField[]>(DEFAULT_CLASS_FIELDS)

  // Expense & AI Receipt state
  const [uploadingReceipt, setUploadingReceipt] = useState(false)
  const [lastReceipt, setLastReceipt] = useState<ReceiptDTO | null>(null)
  const [expVendor, setExpVendor] = useState('')
  const [expAmountNgn, setExpAmountNgn] = useState('')
  const [expCategory, setExpCategory] = useState('Generator fuel')
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [expNotes, setExpNotes] = useState('')
  const [expTxSignature, setExpTxSignature] = useState('')
  const [savingExpense, setSavingExpense] = useState(false)

  useEffect(() => {
    if (walletAddress && !newTreasury) {
      setNewTreasury(walletAddress)
    }
  }, [walletAddress, newTreasury])

  const loadPools = useCallback(async () => {
    setLoadingPools(true)
    try {
      const res = await api.pools.list(false)
      setPools(res.pools)
      if (!selectedPoolId && res.pools[0]) {
        setSelectedPoolId(res.pools[0].id)
      }
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to load pools')
    } finally {
      setLoadingPools(false)
    }
  }, [selectedPoolId])

  const loadSelectedPool = useCallback(async (id: string) => {
    if (!id) return
    try {
      const detail = await api.pools.get(id)
      setSelectedPool(detail)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to load pool details')
    }
  }, [])

  useEffect(() => {
    void loadPools()
  }, [loadPools])

  useEffect(() => {
    if (selectedPoolId) {
      void loadSelectedPool(selectedPoolId)
    }
  }, [selectedPoolId, loadSelectedPool, authenticated])

  async function handleCreatePool(e: FormEvent) {
    e.preventDefault()
    setErrorNotice(null)
    setStatusNotice(null)
    setCreatingPool(true)
    try {
      const created = await api.pools.create({
        title: newTitle.trim(),
        subtitle: newSubtitle.trim(),
        type: newType,
        treasuryWallet: newTreasury.trim(),
        token: newToken,
        contributionNgn: Number(newContributionNgn) || 0,
        contributionToken: Number(newContributionToken) || 0,
        targetNgn: Number(newTargetNgn) || 0,
        cycleLabel: newCycleLabel.trim() || undefined,
      })
      setShowCreateForm(false)
      setNewTitle('')
      setNewSubtitle('')
      setStatusNotice(`Created pool "${newTitle.trim()}"!`)
      await loadPools()
      setSelectedPoolId(created.id)
      await loadSelectedPool(created.id)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to create pool')
    } finally {
      setCreatingPool(false)
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault()
    if (!selectedPool) return
    setErrorNotice(null)
    try {
      await api.pools.addMember(selectedPool.id, {
        name: memberName.trim(),
        phone: memberPhone.trim() || undefined,
        shareNgn: memberShareNgn ? Number(memberShareNgn) : undefined,
      })
      setMemberName('')
      setMemberPhone('')
      setMemberShareNgn('')
      setStatusNotice('Member added.')
      await loadSelectedPool(selectedPool.id)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to add member')
    }
  }

  async function handleAddClass(e: FormEvent) {
    e.preventDefault()
    if (!selectedPool) return
    setErrorNotice(null)
    try {
      await api.pools.addClass(selectedPool.id, {
        name: className.trim(),
        feeNgn: Number(classFeeNgn) || 0,
        feeToken: Number(classFeeToken) || 1,
        expectedCount: Number(classExpected) || 0,
        fields: classFields.filter((f) => f.fieldKey.trim() && f.label.trim()),
      })
      setClassName('')
      setStatusNotice('Paid class created with custom payer form.')
      await loadSelectedPool(selectedPool.id)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to create class')
    }
  }

  async function handleReceiptFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !selectedPool) return
    setUploadingReceipt(true)
    setErrorNotice(null)
    setStatusNotice(null)

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Failed to read image file'))
        reader.readAsDataURL(file)
      })

      const res = await api.pools.uploadReceipt(selectedPool.id, {
        imageBase64: base64,
        mimeType: file.type,
        filename: file.name,
      })

      setLastReceipt(res.receipt)
      if (res.receipt.vendor) setExpVendor(res.receipt.vendor)
      if (res.receipt.amountNgn > 0) setExpAmountNgn(String(res.receipt.amountNgn))
      if (res.receipt.receiptDate) setExpDate(res.receipt.receiptDate)
      if (res.receipt.category) setExpCategory(res.receipt.category)
      if (res.receipt.notes) setExpNotes(res.receipt.notes)

      setStatusNotice(
        res.receipt.extractionMethod === 'ai'
          ? `AI extracted receipt details (${Math.round(res.receipt.ocrConfidence * 100)}% confidence). Review and save below.`
          : 'Receipt attached. AI key not configured — fill in or edit the expense details below.',
      )
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Receipt upload failed')
    } finally {
      setUploadingReceipt(false)
    }
  }

  async function handleSaveExpense(e: FormEvent) {
    e.preventDefault()
    if (!selectedPool) return
    setSavingExpense(true)
    setErrorNotice(null)
    try {
      const res = await api.pools.addExpense(selectedPool.id, {
        vendor: expVendor.trim(),
        amountNgn: Number(expAmountNgn),
        category: expCategory,
        expenseDate: expDate,
        notes: expNotes.trim(),
        txSignature: expTxSignature.trim() || undefined,
        receiptId: lastReceipt?.id,
        cycleId: selectedPool.activeCycle?.id,
      })
      setExpVendor('')
      setExpAmountNgn('')
      setExpNotes('')
      setExpTxSignature('')
      setLastReceipt(null)
      setStatusNotice(
        res.verifiedOnChain
          ? 'Expense saved and transaction verified on Solana!'
          : 'Expense saved and published to the public timeline.',
      )
      await loadSelectedPool(selectedPool.id)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to save expense')
    } finally {
      setSavingExpense(false)
    }
  }

  async function handleSweepPending() {
    setErrorNotice(null)
    try {
      const res = await api.payments.sweep()
      setStatusNotice(`Checked ${res.checked} pending payments; confirmed ${res.confirmed} on-chain.`)
      if (selectedPool) await loadSelectedPool(selectedPool.id)
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Sweep failed')
    }
  }

  return (
    <div className="min-h-svh">
      <AppNavbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-semibold tracking-tight">Admin Console</h1>
            <p className="text-sm text-muted-foreground">
              Create non-custodial pools & paid classes, verify Solana Pay inflows, and log AI-parsed receipts.
            </p>
          </div>
          {authenticated ? (
            <Button onClick={() => setShowCreateForm((v) => !v)}>
              <Plus className="size-4" />
              {showCreateForm ? 'Close Form' : 'New Pool / Class'}
            </Button>
          ) : null}
        </div>

        {/* Auth Gate Banner */}
        {!authenticated ? (
          <Card className="mb-8 border-primary/30 bg-primary/5 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Wallet className="size-5 text-primary" />
                Sign in with your Solana Wallet (SIWS)
              </CardTitle>
              <CardDescription>
                Pool admins sign a one-time message to prove wallet ownership. Public dashboards and payers never need to log in.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              {browserWallet ? (
                <Button disabled={authLoading} onClick={() => void signInWithBrowserWallet()}>
                  <Wallet className="size-4" />
                  Sign in with {browserWallet.name}
                </Button>
              ) : null}
              <Button
                variant={browserWallet ? 'outline' : 'default'}
                disabled={authLoading}
                onClick={() => void signInWithDevnetWallet()}
              >
                <ShieldCheck className="size-4" />
                Sign in with Devnet Test Wallet
              </Button>
              {authError ? <p className="w-full text-xs text-destructive">{authError}</p> : null}
            </CardContent>
          </Card>
        ) : null}

        {statusNotice ? (
          <div className="mb-4 rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground">
            {statusNotice}
          </div>
        ) : null}
        {errorNotice ? (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errorNotice}
          </div>
        ) : null}

        {/* Create Pool Form */}
        {authenticated && showCreateForm ? (
          <Card className="mb-8 shadow-soft">
            <CardHeader>
              <CardTitle>Create a New Pool or Paid Class</CardTitle>
              <CardDescription>
                Non-custodial: funds go directly to your Solana devnet treasury wallet.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreatePool} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pool-title">Pool / Class Title</Label>
                  <Input
                    id="pool-title"
                    required
                    placeholder="e.g. Hostel C Solar Fuel Pool"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-subtitle">Subtitle</Label>
                  <Input
                    id="pool-subtitle"
                    placeholder="e.g. UniUyo Permanent Site · Weekly"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-type">Type</Label>
                  <select
                    id="pool-type"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'pool' | 'class')}
                  >
                    <option value="pool">Shared Expense Pool</option>
                    <option value="class">Paid Class / Registration</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-token">Settlement Token (Devnet)</Label>
                  <select
                    id="pool-token"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={newToken}
                    onChange={(e) => setNewToken(e.target.value as 'USDC' | 'SOL')}
                  >
                    <option value="USDC">USDC (Devnet SPL)</option>
                    <option value="SOL">SOL (Devnet Native)</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="pool-treasury">Treasury Wallet Address (Solana Public Key)</Label>
                  <Input
                    id="pool-treasury"
                    required
                    className="font-mono text-xs"
                    placeholder="Your Solana devnet wallet address"
                    value={newTreasury}
                    onChange={(e) => setNewTreasury(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-ngn">Contribution Share (NGN)</Label>
                  <Input
                    id="pool-ngn"
                    type="number"
                    min="0"
                    value={newContributionNgn}
                    onChange={(e) => setNewContributionNgn(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-amt-token">Contribution Share ({newToken})</Label>
                  <Input
                    id="pool-amt-token"
                    type="number"
                    step="0.0001"
                    min="0"
                    value={newContributionToken}
                    onChange={(e) => setNewContributionToken(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-target">Cycle Target (NGN)</Label>
                  <Input
                    id="pool-target"
                    type="number"
                    min="0"
                    value={newTargetNgn}
                    onChange={(e) => setNewTargetNgn(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pool-cycle">Initial Cycle Label</Label>
                  <Input
                    id="pool-cycle"
                    value={newCycleLabel}
                    onChange={(e) => setNewCycleLabel(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={creatingPool}>
                    {creatingPool ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                    Create Pool
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : null}

        {/* Main Workspace: Pool List + Selected Pool Management */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="shadow-soft lg:col-span-4">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Pools & Classes</CardTitle>
                <Button variant="ghost" size="icon" onClick={() => void loadPools()}>
                  <RefreshCw className={`size-4 ${loadingPools ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {pools.map((p) => {
                const isSelected = p.id === selectedPoolId
                const isOwner = Boolean(walletAddress && p.adminWallet === walletAddress)
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPoolId(p.id)}
                    className={`w-full rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border/70 hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{p.title}</span>
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {p.isDemo ? 'Demo' : isOwner ? 'Yours' : p.token}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatNgn(p.totalCollectedNgn)} collected · {p.paidCount} paid
                    </p>
                  </button>
                )
              })}
            </CardContent>
          </Card>

          <div className="lg:col-span-8">
            {selectedPool ? (
              <Card className="shadow-soft">
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-2xl">{selectedPool.title}</CardTitle>
                        {selectedPool.viewerIsAdmin ? (
                          <Badge className="text-xs">Admin</Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Read-only
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="mt-1">
                        Treasury:{' '}
                        <span className="font-mono">{shortAddress(selectedPool.treasuryWallet)}</span>
                        {' · '}
                        {selectedPool.onChainBalance
                          ? `${selectedPool.onChainBalance.usdc} USDC / ${selectedPool.onChainBalance.sol} SOL`
                          : 'Devnet'}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/p/${selectedPool.slug}`}>
                          Public Dashboard
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                      <CopyButton value={selectedPool.blinkUrl} label="Copy Blink" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="payments">
                    <TabsList className="mb-4 w-full justify-start overflow-x-auto">
                      <TabsTrigger value="payments">
                        Payments ({selectedPool.payments.length})
                      </TabsTrigger>
                      <TabsTrigger value="expenses">
                        Expenses & Receipts ({selectedPool.expenses.length})
                      </TabsTrigger>
                      <TabsTrigger value="members">
                        Members ({selectedPool.members.length})
                      </TabsTrigger>
                      <TabsTrigger value="classes">
                        Classes ({selectedPool.classes.length})
                      </TabsTrigger>
                    </TabsList>

                    {/* Payments Tab */}
                    <TabsContent value="payments" className="space-y-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-muted-foreground">
                          {selectedPool.viewerIsAdmin
                            ? 'Showing full unmasked payer data.'
                            : 'Sensitive fields are masked unless you are the pool admin.'}
                        </p>
                        <Button variant="outline" size="sm" onClick={() => void handleSweepPending()}>
                          <CheckCircle2 className="size-3.5" />
                          Sweep Pending On-Chain
                        </Button>
                      </div>

                      <div className="divide-y divide-border/70">
                        {selectedPool.payments.map((pay) => (
                          <div
                            key={pay.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{pay.payerName}</span>
                                <StatusBadge
                                  status={pay.status === 'PAID' ? 'PAID' : 'PENDING'}
                                />
                              </div>
                              {Object.keys(pay.payerData).length > 0 ? (
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {Object.entries(pay.payerData)
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(' · ')}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{formatNgn(pay.amountNgn)}</span>
                              {pay.explorerUrl ? (
                                <a
                                  href={pay.explorerUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-primary hover:underline"
                                >
                                  Explorer
                                </a>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={async () => {
                                    const res = await api.payments.verify(pay.id)
                                    setStatusNotice(
                                      res.verified
                                        ? 'Payment confirmed on-chain!'
                                        : res.reason || 'Not confirmed yet.',
                                    )
                                    await loadSelectedPool(selectedPool.id)
                                  }}
                                >
                                  Verify
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Expenses & AI Receipt Capture Tab */}
                    <TabsContent value="expenses" className="space-y-6">
                      {selectedPool.viewerIsAdmin ? (
                        <div className="space-y-4 rounded-xl border border-border/80 bg-muted/25 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                                <Sparkles className="size-4 text-primary" />
                                AI Receipt Capture & Expense Entry
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                Upload a receipt photo to auto-extract vendor, amount, date, and category — or enter manually.
                              </p>
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-primary/30 bg-background px-3 py-1.5 text-xs font-medium hover:bg-muted">
                              {uploadingReceipt ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Upload className="size-3.5 text-primary" />
                              )}
                              {uploadingReceipt ? 'Extracting…' : 'Upload Receipt'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleReceiptFileChange}
                              />
                            </label>
                          </div>

                          <form onSubmit={handleSaveExpense} className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                              <Label htmlFor="exp-vendor">Vendor</Label>
                              <Input
                                id="exp-vendor"
                                required
                                placeholder="e.g. NNPC Retail, Ikot Ekpene Road"
                                value={expVendor}
                                onChange={(e) => setExpVendor(e.target.value)}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor="exp-amount">Amount (NGN)</Label>
                              <Input
                                id="exp-amount"
                                type="number"
                                required
                                min="1"
                                placeholder="42500"
                                value={expAmountNgn}
                                onChange={(e) => setExpAmountNgn(e.target.value)}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor="exp-category">Category</Label>
                              <Input
                                id="exp-category"
                                value={expCategory}
                                onChange={(e) => setExpCategory(e.target.value)}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label htmlFor="exp-date">Date</Label>
                              <Input
                                id="exp-date"
                                type="date"
                                required
                                value={expDate}
                                onChange={(e) => setExpDate(e.target.value)}
                              />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                              <Label htmlFor="exp-tx">
                                Solana Outflow Tx Signature (optional — verified on-chain)
                              </Label>
                              <Input
                                id="exp-tx"
                                className="font-mono text-xs"
                                placeholder="Paste Solana devnet transaction signature"
                                value={expTxSignature}
                                onChange={(e) => setExpTxSignature(e.target.value)}
                              />
                            </div>
                            <div className="space-y-1 sm:col-span-2">
                              <Label htmlFor="exp-notes">Notes</Label>
                              <Input
                                id="exp-notes"
                                placeholder="e.g. 48.2 litres PMS · pump 3"
                                value={expNotes}
                                onChange={(e) => setExpNotes(e.target.value)}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <Button type="submit" disabled={savingExpense}>
                                {savingExpense ? (
                                  <Loader2 className="mr-2 size-4 animate-spin" />
                                ) : (
                                  <Receipt className="mr-2 size-4" />
                                )}
                                Publish Expense to Public Timeline
                              </Button>
                            </div>
                          </form>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Create your own pool to record expenses and upload receipts.
                        </p>
                      )}

                      <div className="space-y-3">
                        {selectedPool.expenses.map((exp) => (
                          <div
                            key={exp.id}
                            className="flex items-center justify-between rounded-lg border border-border/70 p-3 text-sm"
                          >
                            <div>
                              <p className="font-medium">{exp.vendor}</p>
                              <p className="text-xs text-muted-foreground">
                                {exp.expenseDate} · {exp.category}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold">{formatNgn(exp.amountNgn)}</p>
                              {exp.explorerUrl ? (
                                <a
                                  href={exp.explorerUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-xs text-primary hover:underline"
                                >
                                  View tx
                                </a>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Members Tab */}
                    <TabsContent value="members" className="space-y-4">
                      {selectedPool.viewerIsAdmin ? (
                        <form
                          onSubmit={handleAddMember}
                          className="grid gap-3 rounded-xl border border-border/80 bg-muted/25 p-4 sm:grid-cols-3"
                        >
                          <Input
                            placeholder="Member full name"
                            required
                            value={memberName}
                            onChange={(e) => setMemberName(e.target.value)}
                          />
                          <Input
                            placeholder="Phone (optional)"
                            value={memberPhone}
                            onChange={(e) => setMemberPhone(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <Input
                              type="number"
                              placeholder={`Share (${selectedPool.contributionNgn})`}
                              value={memberShareNgn}
                              onChange={(e) => setMemberShareNgn(e.target.value)}
                            />
                            <Button type="submit" size="sm">
                              <Users className="size-4" />
                              Add
                            </Button>
                          </div>
                        </form>
                      ) : null}

                      <div className="divide-y divide-border/70">
                        {selectedPool.members.map((m) => (
                          <div key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                            <div>
                              <p className="font-medium">{m.name}</p>
                              {m.phone ? (
                                <p className="text-xs text-muted-foreground">{m.phone}</p>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-3">
                              <span>{formatNgn(m.shareNgn)}</span>
                              {selectedPool.viewerIsAdmin ? (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={async () => {
                                    await api.pools.removeMember(selectedPool.id, m.id)
                                    await loadSelectedPool(selectedPool.id)
                                  }}
                                >
                                  <Trash2 className="size-4 text-muted-foreground" />
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>

                    {/* Classes Tab */}
                    <TabsContent value="classes" className="space-y-4">
                      {selectedPool.viewerIsAdmin ? (
                        <form
                          onSubmit={handleAddClass}
                          className="space-y-3 rounded-xl border border-border/80 bg-muted/25 p-4"
                        >
                          <h3 className="text-sm font-semibold">Add Paid Class / Payer Form</h3>
                          <div className="grid gap-3 sm:grid-cols-3">
                            <Input
                              placeholder="Class name (e.g. CSC 301)"
                              required
                              value={className}
                              onChange={(e) => setClassName(e.target.value)}
                            />
                            <Input
                              type="number"
                              placeholder="Fee (NGN)"
                              required
                              value={classFeeNgn}
                              onChange={(e) => setClassFeeNgn(e.target.value)}
                            />
                            <Input
                              type="number"
                              step="0.01"
                              placeholder={`Fee (${selectedPool.token})`}
                              required
                              value={classFeeToken}
                              onChange={(e) => setClassFeeToken(e.target.value)}
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-medium text-muted-foreground">
                                Custom Payer Fields
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setClassFields((prev) => [
                                    ...prev,
                                    {
                                      fieldKey: `field${prev.length + 1}`,
                                      label: 'Department',
                                      fieldType: 'text',
                                      required: false,
                                      isSensitive: false,
                                      placeholder: 'Computer Science',
                                    },
                                  ])
                                }
                              >
                                <Plus className="size-3" />
                                Add Field
                              </Button>
                            </div>
                            {classFields.map((f, idx) => (
                              <div key={idx} className="grid gap-2 sm:grid-cols-4">
                                <Input
                                  value={f.label}
                                  placeholder="Label"
                                  onChange={(e) =>
                                    setClassFields((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, label: e.target.value } : item,
                                      ),
                                    )
                                  }
                                />
                                <Input
                                  value={f.fieldKey}
                                  placeholder="Key"
                                  onChange={(e) =>
                                    setClassFields((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, fieldKey: e.target.value } : item,
                                      ),
                                    )
                                  }
                                />
                                <label className="flex items-center gap-1.5 text-xs">
                                  <input
                                    type="checkbox"
                                    checked={f.required}
                                    onChange={(e) =>
                                      setClassFields((prev) =>
                                        prev.map((item, i) =>
                                          i === idx ? { ...item, required: e.target.checked } : item,
                                        ),
                                      )
                                    }
                                  />
                                  Required
                                </label>
                                <label className="flex items-center gap-1.5 text-xs">
                                  <input
                                    type="checkbox"
                                    checked={f.isSensitive}
                                    onChange={(e) =>
                                      setClassFields((prev) =>
                                        prev.map((item, i) =>
                                          i === idx
                                            ? { ...item, isSensitive: e.target.checked }
                                            : item,
                                        ),
                                      )
                                    }
                                  />
                                  Mask publicly
                                </label>
                              </div>
                            ))}
                          </div>
                          <Button type="submit" size="sm">
                            Save Class
                          </Button>
                        </form>
                      ) : null}

                      <div className="space-y-3">
                        {selectedPool.classes.map((cls) => (
                          <div key={cls.id} className="rounded-lg border border-border/70 p-3 text-sm">
                            <div className="flex items-center justify-between">
                              <span className="font-medium">{cls.name}</span>
                              <span>
                                {formatNgn(cls.feeNgn)} ({cls.feeToken} {selectedPool.token})
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Fields: {cls.fields.map((f) => `${f.label}${f.required ? '*' : ''}`).join(', ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  )
}
