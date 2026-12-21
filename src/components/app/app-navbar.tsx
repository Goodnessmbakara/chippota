import { LogOut, ShieldCheck, Wallet } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Logo } from '@/components/brand/logo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/auth-context'
import { detectBrowserWallet, shortAddress } from '@/lib/wallet'

export function AppNavbar() {
  const { authenticated, walletAddress, loading, signInWithBrowserWallet, signInWithDevnetWallet, signOut } =
    useAuth()
  const location = useLocation()
  const browserWallet = detectBrowserWallet()

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="shrink-0">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            <Link
              to="/p/lodge-b-fuel"
              className={`transition-colors hover:text-foreground ${
                location.pathname === '/p/lodge-b-fuel' ? 'font-medium text-foreground' : ''
              }`}
            >
              Lodge Pool
            </Link>
            <Link
              to="/p/csc-301-tutorial"
              className={`transition-colors hover:text-foreground ${
                location.pathname === '/p/csc-301-tutorial' ? 'font-medium text-foreground' : ''
              }`}
            >
              Paid Class
            </Link>
            <Link
              to="/app"
              className={`transition-colors hover:text-foreground ${
                location.pathname === '/app' ? 'font-medium text-foreground' : ''
              }`}
            >
              Admin Console
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="hidden border-primary/30 text-xs text-primary sm:inline-flex">
            Solana Devnet
          </Badge>

          {authenticated && walletAddress ? (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="gap-1.5 px-2.5 py-1 font-mono text-xs">
                <ShieldCheck className="size-3.5 text-primary" />
                {shortAddress(walletAddress)}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                <LogOut className="size-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {browserWallet ? (
                <Button
                  size="sm"
                  disabled={loading}
                  onClick={() => void signInWithBrowserWallet()}
                >
                  <Wallet className="size-3.5" />
                  Connect {browserWallet.name}
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={loading}
                  onClick={() => void signInWithDevnetWallet()}
                >
                  <Wallet className="size-3.5" />
                  Devnet Wallet Sign-In
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
