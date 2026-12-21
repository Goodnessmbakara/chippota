import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react'
import { GithubIcon } from '@/components/brand/github-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const chips = ['Solana Pay', 'Blinks', 'Receipt OCR', 'Public dashboard']

export function Hero() {
  return (
    <section id="top" className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <Badge variant="outline" className="mb-5 h-7 gap-1.5 border-primary/20 bg-primary/5 px-3 text-primary">
            <Sparkles className="size-3.5" />
            Solana Campus Program · UniUyo Demo Day
          </Badge>
          <h1 className="max-w-xl text-4xl leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
            Shared costs, settled in the open.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            Transparent shared expense, paid class, and savings pooling for everyday Nigerian group
            costs — generator and solar fuel, shared transport, utilities, rent, bulk food, and
            campus dues — powered by Solana Pay, Blinks, and receipt OCR.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild className="h-12 px-5 text-base">
              <a href="#preview">
                Explore Live Preview
                <ArrowRight />
              </a>
            </Button>
            <Button asChild variant="outline" className="h-12 px-5 text-base">
              <a href="https://github.com/Goodnessmbakara/chippota" target="_blank" rel="noreferrer">
                <GithubIcon className="size-4" />
                View on GitHub
              </a>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap gap-2">
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-[2rem] bg-primary/5 blur-2xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[1.6rem] border border-border bg-card p-5 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Lodge B · this week
                </p>
                <p className="mt-2 font-heading text-3xl text-foreground">₦86,400</p>
                <p className="text-sm text-muted-foreground">54.00 USDC · demo balance</p>
              </div>
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                6 of 8 paid
              </span>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-3/4 rounded-full bg-primary" />
            </div>
            <div className="mt-5 space-y-3">
              {[
                ['Adaeze Okon', 'PAID'],
                ['Ibrahim Musa', 'PAID'],
                ['Chioma Eze', 'PENDING'],
              ].map(([name, status]) => (
                <div key={name} className="flex items-center justify-between rounded-xl bg-muted/70 px-3 py-2.5">
                  <span className="text-sm font-medium">{name}</span>
                  <span
                    className={
                      status === 'PAID'
                        ? 'text-xs font-semibold text-primary'
                        : 'text-xs font-semibold text-amber-foreground'
                    }
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-primary/15 bg-primary/5 px-3 py-2.5 text-sm text-primary">
              <ShieldCheck className="size-4" />
              Every inflow and receipt outflow stays auditable.
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
