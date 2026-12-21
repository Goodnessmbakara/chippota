import { Badge } from '@/components/ui/badge'
import type { PaymentStatus } from '../../../shared/preview-data'

export function StatusBadge({ status }: { status: PaymentStatus }) {
  if (status === 'PAID') {
    return (
      <Badge className="bg-primary/10 text-primary hover:bg-primary/10" variant="secondary">
        PAID
      </Badge>
    )
  }

  return (
    <Badge className="bg-amber/20 text-amber-foreground hover:bg-amber/20" variant="secondary">
      PENDING
    </Badge>
  )
}
