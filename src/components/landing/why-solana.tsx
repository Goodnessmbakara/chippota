import { Eye, LockKeyhole, ShieldCheck, Zap } from 'lucide-react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const points = [
  {
    title: 'Instant finality',
    description: 'Members see a payment land in seconds, which matters when the generator is already dry.',
    icon: Zap,
  },
  {
    title: 'Public verifiable balances',
    description: 'Anyone can audit USDC or SOL pool balances and contributor status without asking the treasurer.',
    icon: Eye,
  },
  {
    title: 'Solana Pay & Blinks, no program bloat',
    description: 'Payments use Solana Pay and Blinks with reference keys, so Phase 1 stays lean and inspectable.',
    icon: ShieldCheck,
  },
  {
    title: 'Privacy-first form data',
    description:
      'Phone, email, and registration number stay off-chain at the app layer, with consent and visibility controls.',
    icon: LockKeyhole,
  },
]

export function WhySolana() {
  return (
    <section id="why-solana" className="scroll-mt-24 border-y border-border/70 bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Why Solana & privacy</p>
          <h2 className="mt-2 text-3xl tracking-tight sm:text-4xl">Fast settlement, public proof, private personal data.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {points.map((item) => (
            <Card key={item.title} className="shadow-soft">
              <CardHeader>
                <span className="mb-3 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <item.icon className="size-5" />
                </span>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription className="leading-6">{item.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
