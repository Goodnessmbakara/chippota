import { Fuel, GraduationCap } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ClassPreview } from '@/components/landing/class-preview'
import { LodgePreview } from '@/components/landing/lodge-preview'
import { usePreviewCatalog } from '@/hooks/use-preview-catalog'

export function PreviewSection() {
  const catalog = usePreviewCatalog()

  return (
    <section id="preview" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Interactive preview</p>
        <h2 className="mt-2 text-3xl tracking-tight sm:text-4xl">See a pool the way members and judges would.</h2>
        <p className="mt-3 text-muted-foreground">
          Toggle between two realistic Nigerian use cases. Every figure below is interactive demo
          data while the full Solana devnet MVP is being wired up in Phase 2.
        </p>
      </div>

      <div className="mb-5 rounded-2xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber-foreground">
        {catalog.disclaimer}
      </div>

      <Tabs defaultValue="lodge" className="gap-5">
        <TabsList className="!h-auto w-full flex-col gap-1 p-1 sm:!h-11 sm:w-fit sm:flex-row">
          <TabsTrigger value="lodge" className="h-10 w-full px-4 sm:w-auto">
            <Fuel />
            UniUyo Lodge B fuel pool
          </TabsTrigger>
          <TabsTrigger value="class" className="h-10 w-full px-4 sm:w-auto">
            <GraduationCap />
            CSC 301 paid tutorial
          </TabsTrigger>
        </TabsList>
        <TabsContent value="lodge">
          <LodgePreview pool={catalog.lodge} />
        </TabsContent>
        <TabsContent value="class">
          <ClassPreview pool={catalog.tutorial} />
        </TabsContent>
      </Tabs>
    </section>
  )
}
