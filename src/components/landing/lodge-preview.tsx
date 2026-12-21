import { ExternalLink, Fuel, ScanLine } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CopyButton } from '@/components/landing/copy-button'
import { StatusBadge } from '@/components/landing/status-badge'
import { formatNgn } from '@/lib/format'
import type { LodgePoolPreview } from '../../../shared/preview-data'

export function LodgePreview({ pool }: { pool: LodgePoolPreview }) {
  const progress = Math.round((pool.balanceNgn / pool.targetNgn) * 100)

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
      <Card className="shadow-soft">
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="font-heading text-xl">{pool.title}</CardTitle>
              <CardDescription className="mt-1">{pool.subtitle}</CardDescription>
            </div>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {pool.cycleLabel}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-primary px-4 py-4 text-primary-foreground">
              <p className="text-xs uppercase tracking-[0.14em] text-primary-foreground/75">Pool balance</p>
              <p className="mt-2 font-heading text-3xl">{formatNgn(pool.balanceNgn)}</p>
              <p className="mt-1 text-sm text-primary-foreground/80">{pool.balanceUsdc.toFixed(2)} USDC</p>
              <p className="mt-2 text-xs text-primary-foreground/75">
                Includes {formatNgn(pool.carryOverNgn)} carried over
              </p>
            </div>
            <div className="rounded-2xl bg-muted px-4 py-4">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Weekly share</p>
              <p className="mt-2 font-heading text-2xl">{formatNgn(pool.contributionNgn)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{pool.fxNote}</p>
            </div>
            <div className="rounded-2xl bg-muted px-4 py-4">
              <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Collection</p>
              <p className="mt-2 font-heading text-2xl">
                {pool.paidCount}/{pool.memberCount}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">members paid this cycle</p>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Toward {formatNgn(pool.targetNgn)} target</span>
              <span className="font-medium">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-semibold">Contributors</h3>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border">
              {pool.contributors.map((contributor) => (
                <li key={contributor.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{contributor.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatNgn(contributor.amountNgn)}
                      {contributor.paidAt ? ` · ${contributor.paidAt}` : ' · awaiting payment'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={contributor.status} />
                    {contributor.explorerUrl ? (
                      <a
                        href={contributor.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Devnet tx
                        <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">No signature yet</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle>Solana Pay QR</CardTitle>
            <CardDescription>Scan to pay this week’s fuel share. Demo reference only.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <div className="rounded-2xl border border-border bg-white p-4">
              <QRCodeSVG value={pool.solanaPayUrl} size={168} bgColor="#ffffff" fgColor="#0F3D2E" />
            </div>
            <p className="w-full break-all rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
              {pool.blinkUrl}
            </p>
            <CopyButton value={pool.blinkUrl} label="Copy Blink share link" />
          </CardContent>
        </Card>

        <Card className="shadow-soft">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ScanLine className="size-4 text-primary" />
              <CardTitle>OCR receipt outflow</CardTitle>
            </div>
            <CardDescription>Fuel station receipt parsed into a public outflow log.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-2xl border border-dashed border-border bg-[oklch(0.985_0.01_90)] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Vendor</p>
                  <p className="mt-1 font-medium">{pool.outflow.vendor}</p>
                </div>
                <Fuel className="size-5 text-primary" />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Amount</dt>
                  <dd className="font-semibold">{formatNgn(pool.outflow.amountNgn)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-semibold">{pool.outflow.date}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="font-semibold">{pool.outflow.category}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">OCR confidence</dt>
                  <dd className="font-semibold">{Math.round(pool.outflow.ocrConfidence * 100)}%</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs text-muted-foreground">{pool.outflow.notes}</p>
              <a
                href={pool.outflow.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View outflow on Solana Explorer
                <ExternalLink className="size-3" />
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
