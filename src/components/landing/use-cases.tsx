import { Bus, Fuel, GraduationCap, Home, ShoppingBasket, Ticket } from 'lucide-react'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const useCases = [
  {
    title: 'Generator & Solar Fuel',
    description: 'Keep lodge generators and solar backups funded without chasing transfers in the group chat.',
    icon: Fuel,
  },
  {
    title: 'Shared Transport',
    description: 'Split campus shuttles, weekend trips, and airport runs with a public contribution list.',
    icon: Bus,
  },
  {
    title: 'Paid Classes & Tutorials',
    description: 'Collect tutorial fees with a custom payer form and a Blink anyone can open.',
    icon: GraduationCap,
  },
  {
    title: 'Bulk Food (Ajo)',
    description: 'Pool rice, oil, and market runs, then attach the vendor receipt to the outflow.',
    icon: ShoppingBasket,
  },
  {
    title: 'Campus Dues & Events',
    description: 'Track departmental dues, faculty week, and association levies in one dashboard.',
    icon: Ticket,
  },
  {
    title: 'Lodge Utilities & Rent',
    description: 'Coordinate PHCN bills, water, and shared rent with visible paid and pending status.',
    icon: Home,
  },
]

export function UseCases() {
  return (
    <section id="use-cases" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
      <div className="mb-10 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Use cases</p>
        <h2 className="mt-2 text-3xl tracking-tight sm:text-4xl">Built for the costs Nigerian groups already share.</h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {useCases.map((item) => (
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
    </section>
  )
}
