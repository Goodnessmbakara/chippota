import { GithubIcon } from '@/components/brand/github-icon'
import { Logo } from '@/components/brand/logo'

export function Footer() {
  return (
    <footer className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <div className="space-y-2">
        <Logo />
        <p className="max-w-md text-sm text-muted-foreground">
          Built for Solana Campus Program UniUyo Demo Day. Transparent pooling for everyday Nigerian
          group costs.
        </p>
      </div>
      <a
        href="https://github.com/Goodnessmbakara/chippota"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <GithubIcon className="size-4" />
        github.com/Goodnessmbakara/chippota
      </a>
    </footer>
  )
}
