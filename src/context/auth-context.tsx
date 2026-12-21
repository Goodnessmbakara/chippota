import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { connectAndSignWithBrowserWallet, signWithDevnetLocalWallet } from '@/lib/wallet'

type AuthContextValue = {
  authenticated: boolean
  walletAddress: string | null
  loading: boolean
  error: string | null
  signInWithBrowserWallet: () => Promise<void>
  signInWithDevnetWallet: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(false)
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const session = await api.auth.me()
      setAuthenticated(session.authenticated)
      setWalletAddress(session.walletAddress)
    } catch {
      setAuthenticated(false)
      setWalletAddress(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const signInWithBrowserWallet = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const signed = await connectAndSignWithBrowserWallet((addr) => api.auth.nonce(addr))
      const verified = await api.auth.verify(signed)
      setAuthenticated(verified.authenticated)
      setWalletAddress(verified.walletAddress)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wallet sign-in failed')
    } finally {
      setLoading(false)
    }
  }, [])

  const signInWithDevnetWallet = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const signed = await signWithDevnetLocalWallet((addr) => api.auth.nonce(addr))
      const verified = await api.auth.verify(signed)
      setAuthenticated(verified.authenticated)
      setWalletAddress(verified.walletAddress)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Devnet wallet sign-in failed')
    } finally {
      setLoading(false)
    }
  }, [])

  const signOut = useCallback(async () => {
    setError(null)
    await api.auth.logout().catch(() => {})
    setAuthenticated(false)
    setWalletAddress(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        walletAddress,
        loading,
        error,
        signInWithBrowserWallet,
        signInWithDevnetWallet,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
