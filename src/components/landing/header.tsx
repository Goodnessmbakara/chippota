import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Logo } from '@/components/brand/logo'

const links = [
  { href: '#preview', label: 'Live preview' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#use-cases', label: 'Use cases' },
  { href: '#why-solana', label: 'Why Solana' },
]

export function Header() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="transition-colors hover:text-foreground">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild className="hidden h-10 px-4 sm:inline-flex">
            <a href="#preview">Explore Live Preview</a>
          </Button>
          <Button asChild className="hidden h-10 px-4 sm:inline-flex">
            <Link to="/app">Launch App</Link>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open ? (
        <div className="border-t border-border/70 px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3 text-sm">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-2 py-2 text-foreground hover:bg-muted"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <Button variant="outline" asChild className="mt-1 h-10">
              <a href="#preview" onClick={() => setOpen(false)}>
                Explore Live Preview
              </a>
            </Button>
            <Button asChild className="h-10">
              <Link to="/app" onClick={() => setOpen(false)}>
                Launch App
              </Link>
            </Button>
          </nav>
        </div>
      ) : null}
    </header>
  )
}
