import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Footer } from '@/components/landing/footer'
import { Header } from '@/components/landing/header'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { PreviewSection } from '@/components/landing/preview-section'
import { UseCases } from '@/components/landing/use-cases'
import { WhySolana } from '@/components/landing/why-solana'
import { AuthProvider } from '@/context/auth-context'
import { AdminAppPage } from '@/pages/admin-app-page'
import { PublicPoolPage } from '@/pages/public-pool-page'

function LandingPage() {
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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/p/:poolId" element={<PublicPoolPage />} />
          <Route path="/app" element={<AdminAppPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
