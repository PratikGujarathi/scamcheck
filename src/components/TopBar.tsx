import { RotateCcw } from 'lucide-react';

interface TopBarProps {
  onNewCheck: () => void;
}

export function TopBar({ onNewCheck }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-hairline bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#checker"
          className="text-lg font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          ScamCheck
        </a>

        <nav className="hidden items-center gap-6 text-sm font-medium text-ink-muted sm:flex">
          <a
            href="#checker"
            className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
          >
            Checker
          </a>
          <a
            href="#how-it-works"
            className="hover:text-ink transition-colors whitespace-nowrap shrink-0"
          >
            How It Works
          </a>
        </nav>

        <button
          type="button"
          onClick={onNewCheck}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-subtle active:scale-[0.98] whitespace-nowrap shrink-0 sm:min-h-[36px]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          New Check
        </button>
      </div>
    </header>
  );
}
