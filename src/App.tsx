import { Footer } from '@/components/landing/footer'
import { Header } from '@/components/landing/header'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { PreviewSection } from '@/components/landing/preview-section'
import { UseCases } from '@/components/landing/use-cases'
import { WhySolana } from '@/components/landing/why-solana'

export default function App() {
  return (
    <div className="min-h-svh">
      <Header />
      <main>
        <Hero />
        <PreviewSection />
        <HowItWorks />
        <UseCases />
        <WhySolana />
      </main>
      <Footer />
    </div>
  )
}
