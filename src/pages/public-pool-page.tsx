import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { formatNgn } from '../../shared/preview-data'
import type { PaymentRequestResponseDTO, PoolDetailDTO } from '../../shared/types'
import { AppNavbar } from '@/components/app/app-navbar'
import { CopyButton } from '@/components/landing/copy-button'
import { StatusBadge } from '@/components/landing/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { api } from '@/lib/api'
import { shortAddress } from '@/lib/wallet'

export function PublicPoolPage() {
  const { poolId = 'lodge-b-fuel' } = useParams()
  const [pool, setPool] = useState<PoolDetailDTO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Payment request state
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')
  const [payerName, setPayerName] = useState('')
  const [payerData, setPayerData] = useState<Record<string, string>>({})
  const [consentGiven, setConsentGiven] = useState(false)
  const [creatingPayment, setCreatingPayment] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)
  const [activeRequest, setActiveRequest] = useState<PaymentRequestResponseDTO | null>(null)
  const [verifying, setVerifying] = useState(false)
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null)

  const loadPool = useCallback(async () => {
    setError(null)
    try {
      const data = await api.pools.get(poolId)
      setPool(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pool')
    } finally {
      setLoading(false)
    }
  }, [poolId])

  useEffect(() => {
    setLoading(true)
    setActiveRequest(null)
    setVerifyMessage(null)
    void loadPool()
  }, [loadPool])

  const activeClass = pool?.classes[0] ?? null

  async function handleCreatePaymentRequest(e: FormEvent) {
    e.preventDefault()
    if (!pool) return
    setPaymentError(null)
    setVerifyMessage(null)
    setCreatingPayment(true)
    try {
      const res = await api.payments.request({
        poolId: pool.id,
        classId: activeClass?.id ?? null,
        cycleId: pool.activeCycle?.id ?? null,
        memberId: selectedMemberId || null,
        payerName: payerName.trim() || undefined,
        payerData,
        consentGiven: activeClass ? consentGiven : true,
      })
      setActiveRequest(res)
      await loadPool()
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Failed to create payment request')
    } finally {
      setCreatingPayment(false)
    }
  }

  async function handleVerifyPayment(paymentId: string) {
    setVerifying(true)
    setVerifyMessage(null)
    try {
      const res = await api.payments.verify(paymentId)
      if (res.verified) {
        setVerifyMessage('Confirmed on-chain! Your payment is now recorded.')
        await loadPool()
      } else {
        setVerifyMessage(res.reason || 'Not found on-chain yet. Complete the transfer and check again.')
      }
    } catch (err) {
      setVerifyMessage(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="min-h-svh">
      <AppNavbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="mr-2 size-5 animate-spin" />
            Loading public pool ledger…
          </div>
        ) : error || !pool ? (
          <Card className="mx-auto max-w-lg">
            <CardHeader>
              <CardTitle>Pool not found</CardTitle>
              <CardDescription>{error || 'We could not find that pool.'}</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-3">
              <Button asChild>
                <Link to="/p/lodge-b-fuel">Open Lodge Demo Pool</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/app">Create a Pool</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Header & KPIs */}
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="capitalize">
                    {pool.type === 'class' ? 'Paid Class' : 'Shared Pool'}
                  </Badge>
                  {pool.isDemo ? (
                    <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-800">
                      Demo Pool (Seeded)
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-primary/40 text-primary">
                      Live Devnet Pool
                    </Badge>
                  )}
                  {pool.activeCycle ? (
                    <Badge variant="outline">{pool.activeCycle.label}</Badge>
                  ) : null}
                </div>
                <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                  {pool.title}
                </h1>
                {pool.subtitle ? (
                  <p className="text-muted-foreground">{pool.subtitle}</p>
                ) : null}
                {pool.description ? (
                  <p className="max-w-2xl text-sm text-muted-foreground">{pool.description}</p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <CopyButton value={window.location.href} label="Copy Public Link" />
                <CopyButton value={pool.blinkUrl} label="Copy Blink" />
                <Button variant="outline" size="sm" onClick={() => void loadPool()}>
                  <RefreshCw className="size-3.5" />
                  Refresh
                </Button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="shadow-soft">
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1.5">
                    <Wallet className="size-3.5 text-primary" />
                    On-Chain Treasury
                  </CardDescription>
                  <CardTitle className="text-2xl">
                    {pool.onChainBalance
                      ? `${pool.onChainBalance.usdc} USDC`
                      : '—'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-muted-foreground">
                  <p>
                    {pool.onChainBalance
                      ? `${pool.onChainBalance.sol} SOL · ${pool.onChainBalance.network}`
                      : 'RPC unavailable'}
                  </p>
                  <a
                    href={`https://explorer.solana.com/address/${pool.treasuryWallet}?cluster=devnet`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
                  >
                    {shortAddress(pool.treasuryWallet)}
                    <ExternalLink className="size-3" />
                  </a>
                </CardContent>
              </Card>

              <Card className="shadow-soft">
                <CardHeader className="pb-2">
                  <CardDescription>Confirmed Inflows</CardDescription>
                  <CardTitle className="text-2xl">{formatNgn(pool.totalCollectedNgn)}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {pool.totalCollectedToken} {pool.token} · {pool.paidCount} paid /{' '}
                  {pool.paidCount + pool.pendingCount} requests
                </CardContent>
              </Card>

              <Card className="shadow-soft">
                <CardHeader className="pb-2">
                  <CardDescription>Logged Outflows</CardDescription>
                  <CardTitle className="text-2xl">{formatNgn(pool.totalExpensesNgn)}</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {pool.expenses.length} {pool.expenses.length === 1 ? 'receipt' : 'receipts'} recorded
                </CardContent>
              </Card>

              <Card className="shadow-soft">
                <CardHeader className="pb-2">
                  <CardDescription>Contribution Share</CardDescription>
                  <CardTitle className="text-2xl">
                    {formatNgn(activeClass?.feeNgn ?? pool.contributionNgn)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-muted-foreground">
                  {activeClass?.feeToken ?? pool.contributionToken} {pool.token} per payer
                </CardContent>
              </Card>
            </div>

            {/* Main 2-column layout: Pay via Solana Pay/Blink + Public Ledgers */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left: Payment & Solana Pay / Blink generator */}
              <Card className="shadow-soft lg:col-span-5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl">
                    <QrCode className="size-5 text-primary" />
                    Pay with Solana Pay or Blink
                  </CardTitle>
                  <CardDescription>
                    Generates a unique on-chain reference key so your transfer verifies automatically.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <form onSubmit={handleCreatePaymentRequest} className="space-y-4">
                    {activeClass ? (
                      <>
                        <div className="rounded-lg border border-border/80 bg-muted/40 p-3 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">{activeClass.name}</span> —{' '}
                          {formatNgn(activeClass.feeNgn)} ({activeClass.feeToken} {pool.token})
                        </div>

                        {activeClass.fields.map((field) => (
                          <div key={field.id} className="space-y-1.5">
                            <Label htmlFor={`field-${field.fieldKey}`}>
                              {field.label}
                              {field.required ? <span className="text-destructive"> *</span> : null}
                            </Label>
                            <Input
                              id={`field-${field.fieldKey}`}
                              type={
                                field.fieldType === 'email'
                                  ? 'email'
                                  : field.fieldType === 'number'
                                    ? 'number'
                                    : 'text'
                              }
                              required={field.required}
                              placeholder={field.placeholder}
                              value={payerData[field.fieldKey] ?? ''}
                              onChange={(e) =>
                                setPayerData((prev) => ({
                                  ...prev,
                                  [field.fieldKey]: e.target.value,
                                }))
                              }
                            />
                          </div>
                        ))}

                        <label className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
                          <input
                            type="checkbox"
                            className="mt-0.5 accent-primary"
                            checked={consentGiven}
                            onChange={(e) => setConsentGiven(e.target.checked)}
                            required
                          />
                          <span>{activeClass.consentText}</span>
                        </label>
                      </>
                    ) : (
                      <>
                        {pool.members.length > 0 ? (
                          <div className="space-y-1.5">
                            <Label htmlFor="member-select">Select member (optional)</Label>
                            <select
                              id="member-select"
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                              value={selectedMemberId}
                              onChange={(e) => {
                                setSelectedMemberId(e.target.value)
                                const found = pool.members.find((m) => m.id === e.target.value)
                                if (found) setPayerName(found.name)
                              }}
                            >
                              <option value="">Other / custom contributor</option>
                              {pool.members.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.name} ({formatNgn(m.shareNgn)})
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : null}

                        <div className="space-y-1.5">
                          <Label htmlFor="payer-name">Your name</Label>
                          <Input
                            id="payer-name"
                            placeholder="e.g. Chioma Eze"
                            required
                            value={payerName}
                            onChange={(e) => setPayerName(e.target.value)}
                          />
                        </div>
                      </>
                    )}

                    {paymentError ? (
                      <p className="text-xs font-medium text-destructive">{paymentError}</p>
                    ) : null}

                    <Button type="submit" className="w-full" disabled={creatingPayment}>
                      {creatingPayment ? (
                        <>
                          <Loader2 className="mr-2 size-4 animate-spin" />
                          Generating Solana Pay QR…
                        </>
                      ) : (
                        `Generate Payment QR (${activeClass?.feeToken ?? pool.contributionToken} ${pool.token})`
                      )}
                    </Button>
                  </form>

                  {activeRequest ? (
                    <div className="space-y-4 rounded-xl border border-primary/25 bg-primary/5 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Scan with Phantom / Solflare</span>
                        <StatusBadge
                          status={activeRequest.payment.status === 'PAID' ? 'PAID' : 'PENDING'}
                        />
                      </div>

                      <div className="flex justify-center rounded-lg bg-white p-4">
                        <QRCodeSVG value={activeRequest.solanaPayUrl} size={184} includeMargin />
                      </div>

                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p className="font-mono">
                          Ref: {shortAddress(activeRequest.reference)}
                        </p>
                        <p>
                          Amount: {activeRequest.amountToken} {activeRequest.token}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <CopyButton value={activeRequest.solanaPayUrl} label="Copy Pay URL" />
                        <CopyButton value={activeRequest.blinkUrl} label="Copy Blink" />
                        <Button
                          size="sm"
                          variant="default"
                          disabled={verifying}
                          onClick={() => void handleVerifyPayment(activeRequest.payment.id)}
                        >
                          {verifying ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="size-3.5" />
                          )}
                          Verify On-Chain
                        </Button>
                      </div>

                      {verifyMessage ? (
                        <p className="rounded-md bg-background/80 p-2 text-xs text-foreground">
                          {verifyMessage}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </CardContent>
              </Card>

              {/* Right: Public Ledger + Outflows */}
              <div className="space-y-6 lg:col-span-7">
                {/* Contributors / Payers */}
                <Card className="shadow-soft">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-xl">Public Payment Ledger</CardTitle>
                        <CardDescription>
                          No wallet login needed to audit. Every confirmed payment links to Solana Explorer.
                        </CardDescription>
                      </div>
                      <Badge variant="outline" className="gap-1 text-xs">
                        {pool.viewerIsAdmin ? (
                          <>
                            <Eye className="size-3 text-primary" />
                            Admin View (Unmasked)
                          </>
                        ) : (
                          <>
                            <EyeOff className="size-3" />
                            Privacy Masked
                          </>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {pool.payments.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        No payment requests yet. Generate the first Solana Pay request on the left.
                      </p>
                    ) : (
                      <div className="divide-y divide-border/70">
                        {pool.payments.map((pay) => (
                          <div
                            key={pay.id}
                            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{pay.payerName}</span>
                                <StatusBadge
                                  status={pay.status === 'PAID' ? 'PAID' : 'PENDING'}
                                />
                              </div>
                              {Object.keys(pay.payerData).length > 0 ? (
                                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                  {Object.entries(pay.payerData).map(([k, v]) => (
                                    <span key={k}>
                                      <span className="opacity-70">{k}:</span> {v}
                                    </span>
                                  ))}
                                </div>
                              ) : null}
                              <p className="font-mono text-[11px] text-muted-foreground">
                                Ref {shortAddress(pay.referenceKey)}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 text-right">
                              <div>
                                <div className="text-sm font-semibold">
                                  {formatNgn(pay.amountNgn)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {pay.amountToken} {pay.token}
                                </div>
                              </div>
                              {pay.explorerUrl ? (
                                <Button variant="outline" size="sm" asChild>
                                  <a href={pay.explorerUrl} target="_blank" rel="noreferrer">
                                    Tx
                                    <ExternalLink className="size-3" />
                                  </a>
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={verifying}
                                  onClick={() => void handleVerifyPayment(pay.id)}
                                >
                                  Verify
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Outflows & Receipts */}
                <Card className="shadow-soft">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-xl">
                      <Receipt className="size-5 text-primary" />
                      Outflows & Receipts
                    </CardTitle>
                    <CardDescription>
                      Every naira spent from the pool, paired with AI-parsed receipts and on-chain proof.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {pool.expenses.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        No expenses recorded for this pool yet.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {pool.expenses.map((exp) => (
                          <div
                            key={exp.id}
                            className="rounded-xl border border-border/80 bg-muted/25 p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h3 className="font-medium">{exp.vendor}</h3>
                                  <Badge variant="secondary" className="text-xs">
                                    {exp.category}
                                  </Badge>
                                  {exp.verifiedOnChain ? (
                                    <Badge
                                      variant="outline"
                                      className="border-primary/40 text-xs text-primary"
                                    >
                                      On-chain verified
                                    </Badge>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {exp.expenseDate}
                                  {exp.notes ? ` · ${exp.notes}` : ''}
                                </p>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold">{formatNgn(exp.amountNgn)}</div>
                                <div className="text-xs text-muted-foreground">
                                  {exp.amountToken} {pool.token}
                                </div>
                              </div>
                            </div>

                            {exp.receipt || exp.explorerUrl ? (
                              <>
                                <Separator className="my-3" />
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  {exp.receipt ? (
                                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                      <Sparkles className="size-3.5 text-primary" />
                                      {exp.receipt.extractionMethod === 'ai'
                                        ? `AI OCR (${Math.round(exp.receipt.ocrConfidence * 100)}% confidence)`
                                        : 'Manual receipt entry'}
                                    </span>
                                  ) : (
                                    <span />
                                  )}
                                  {exp.explorerUrl ? (
                                    <a
                                      href={exp.explorerUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                    >
                                      View outflow on Explorer
                                      <ExternalLink className="size-3" />
                                    </a>
                                  ) : null}
                                </div>
                              </>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {pool.isDemo ? (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-muted-foreground">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
                    <p>
                      This is a seeded demo pool so visitors can test Solana Pay QR generation,
                      Blinks, and privacy masking right away. Want to run a real devnet pool?{' '}
                      <Link to="/app" className="font-medium text-primary underline">
                        Open the Admin Console
                      </Link>
                      .
                    </p>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
