import { useMemo, useState } from 'react'
import { ExternalLink, Eye, EyeOff } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CopyButton } from '@/components/landing/copy-button'
import { StatusBadge } from '@/components/landing/status-badge'
import { formatNgn, maskEmail, maskPhone, maskRegNumber } from '@/lib/format'
import type { ClassPoolPreview } from '../../../shared/preview-data'

type ViewMode = 'public' | 'creator'

export function ClassPreview({ pool }: { pool: ClassPoolPreview }) {
  const [view, setView] = useState<ViewMode>('public')
  const [form, setForm] = useState({
    registrationNumber: '21/EG/CO/014',
    fullName: 'Ndifreke Udo',
    phone: '08034412291',
    email: 'ndifreke.udo@uniuyo.edu.ng',
  })

  const roster = useMemo(() => pool.payers, [pool.payers])

  return (
    <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="font-heading text-xl">{pool.title}</CardTitle>
          <CardDescription>{pool.subtitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-2xl bg-primary px-4 py-4 text-primary-foreground">
            <p className="text-xs uppercase tracking-[0.14em] text-primary-foreground/75">Class fee</p>
            <p className="mt-2 font-heading text-3xl">{formatNgn(pool.feeNgn)}</p>
            <p className="mt-1 text-sm text-primary-foreground/80">
              {pool.feeUsdc.toFixed(2)} USDC · {pool.paidCount}/{pool.expectedCount} paid ·{' '}
              {formatNgn(pool.collectedNgn)} collected
            </p>
          </div>

          <form className="space-y-3" onSubmit={(event) => event.preventDefault()}>
            <p className="text-sm font-semibold">Customizable payer form preview</p>
            {pool.formFields.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={field.key}>
                  {field.label}
                  {field.required ? '' : ' (optional)'}
                </Label>
                <Input
                  id={field.key}
                  value={form[field.key as keyof typeof form]}
                  placeholder={field.placeholder}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                />
              </div>
            ))}
            <p className="text-xs leading-5 text-muted-foreground">
              Phone, email, and registration number stay off-chain at the app layer. The public
              roster only shows what the creator allows.
            </p>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle>Blink pay card</CardTitle>
            <CardDescription>Share in WhatsApp, Telegram, or X. Demo Blink only.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="rounded-2xl border border-border bg-white p-3">
              <QRCodeSVG value={pool.solanaPayUrl} size={132} bgColor="#ffffff" fgColor="#0F3D2E" />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <p className="break-all rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                {pool.blinkUrl}
              </p>
              <CopyButton value={pool.blinkUrl} label="Copy class Blink link" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader className="gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Payer roster</CardTitle>
                <CardDescription>
                  Showing {pool.payers.length} of {pool.expectedCount} payers. Toggle public masking
                  versus the creator’s consented view.
                </CardDescription>
              </div>
              <div className="flex rounded-lg bg-muted p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={view === 'public' ? 'default' : 'ghost'}
                  className="h-8"
                  onClick={() => setView('public')}
                >
                  <EyeOff />
                  Public roster
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={view === 'creator' ? 'default' : 'ghost'}
                  className="h-8"
                  onClick={() => setView('creator')}
                >
                  <Eye />
                  Creator view
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
              {roster.map((payer) => (
                <li key={payer.id} className="space-y-2 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">{payer.fullName}</p>
                    <StatusBadge status={payer.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {view === 'public' ? maskRegNumber(payer.registrationNumber) : payer.registrationNumber}
                    {' · '}
                    {view === 'public' ? maskPhone(payer.phone) : payer.phone}
                    {' · '}
                    {view === 'public' ? maskEmail(payer.email) : payer.email}
                  </p>
                  {payer.explorerUrl ? (
                    <a
                      href={payer.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      Devnet tx
                      <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">Payment pending</span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
