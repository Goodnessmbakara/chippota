import { Link2, ScanSearch, WalletCards } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const steps = [
  {
    step: '01',
    title: 'Create a pool or paid class',
    description:
      'Set the amount, cycle, and an optional custom payer form for registration number, phone, or email.',
    icon: WalletCards,
  },
  {
    step: '02',
    title: 'Share a Solana Pay QR or Blink',
    description:
      'Drop the QR or Blink into WhatsApp, Telegram, or X so members can pay without a custom wallet flow.',
    icon: Link2,
  },
  {
    step: '03',
    title: 'Verify every inflow and outflow',
    description:
      'Watch confirmed payments and OCR-parsed receipt outflows on a public on-chain dashboard.',
    icon: ScanSearch,
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-y border-border/70 bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">How it works</p>
          <h2 className="mt-2 text-3xl tracking-tight sm:text-4xl">Three steps from group chat to public ledger.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((item) => (
            <Card key={item.step} className="shadow-soft">
              <CardHeader>
                <div className="mb-3 flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <item.icon className="size-5" />
                  </span>
                  <span className="font-heading text-2xl text-primary/40">{item.step}</span>
                </div>
                <CardTitle className="text-lg">{item.title}</CardTitle>
                <CardDescription className="text-sm leading-6">{item.description}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
