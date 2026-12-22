import type { RefObject } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  Minus,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import { RESULT_COPY } from '../lib/i18n';
import { RiskGauge } from './RiskGauge';
import type { AnalysisResult, FlagSeverity, OutputLanguage, Verdict } from '../types';

interface ResultCardProps {
  result: AnalysisResult | null;
  status: 'idle' | 'analyzing' | 'ready' | 'error';
  errorMessage: string | null;
  language: OutputLanguage;
  onLanguageChange: (lang: OutputLanguage) => void;
  onRetry: () => void;
  checkedAdviceIds: string[];
  onToggleAdvice: (adviceId: string) => void;
  hasStaleResult: boolean;
  cardRef: RefObject<HTMLElement | null>;
}

const VERDICT_META: Record<
  Verdict,
  {
    icon: typeof ShieldCheck;
    ink: string;
  }
> = {
  Safe: {
    icon: ShieldCheck,
    ink: 'text-safe-ink',
  },
  Suspicious: {
    icon: AlertTriangle,
    ink: 'text-suspicious-ink',
  },
  'Likely Scam': {
    icon: ShieldX,
    ink: 'text-scam-ink',
  },
};

function getHighlightClass(severity: FlagSeverity | undefined): string {
  if (severity === 'high') {
    return 'bg-rose-100/90 text-rose-950';
  }
  if (severity === 'medium') {
    return 'bg-amber-100/90 text-amber-950';
  }
  return 'bg-slate-200/80 text-slate-900';
}

export function ResultCard({
  result,
  status,
  errorMessage,
  language,
  onLanguageChange,
  onRetry,
  checkedAdviceIds,
  onToggleAdvice,
  hasStaleResult,
  cardRef,
}: ResultCardProps) {
  const copy = RESULT_COPY[language];

  if (status === 'analyzing') {
    return (
      <section
        ref={cardRef}
        aria-live="polite"
        aria-busy="true"
        className="flex min-h-[420px] scroll-mt-20 flex-col rounded-2xl border border-border-hairline bg-surface p-5 sm:p-6"
      >
        <div className="flex items-center gap-5 pb-6">
          <div className="h-28 w-28 shrink-0 animate-pulse rounded-full bg-slate-100" />
          <div className="flex-1 space-y-3">
            <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
            <div className="h-6 w-40 animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="space-y-3 border-t border-border-hairline pt-6">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
          <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-14 w-full animate-pulse rounded bg-slate-100" />
        </div>
        <div className="mt-6 space-y-3 border-t border-border-hairline pt-6">
          <div className="h-4 w-28 animate-pulse rounded bg-slate-100" />
          <div className="h-10 w-full animate-pulse rounded bg-slate-100" />
        </div>
      </section>
    );
  }

  if (status === 'error') {
    return (
      <section
        ref={cardRef}
        role="alert"
        aria-live="assertive"
        className="flex min-h-[320px] scroll-mt-20 flex-col justify-between rounded-2xl border border-scam-border bg-surface p-5 sm:p-6"
      >
        <div>
          <div className="flex items-center gap-2.5 text-scam-ink">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight">
              {language === 'hi' ? 'जांच पूरी नहीं हो सकी' : 'Couldn’t complete check'}
            </h2>
          </div>

          <p className="mt-3 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
            {errorMessage || 'Unable to analyze this message right now. Please try again.'}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border-hairline pt-5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover active:scale-[0.99]"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {language === 'hi' ? 'फिर से कोशिश करें' : 'Try again'}
          </button>

          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-hairline bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-slate-100"
          >
            <span>{copy.reportButton}</span>
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </a>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section
        ref={cardRef}
        aria-label="Analysis result"
        className="flex min-h-[360px] scroll-mt-20 flex-col justify-between rounded-2xl border border-border-hairline bg-surface p-5 sm:p-6"
      >
        <div>
          <p className="text-sm font-semibold text-ink">{copy.emptyKicker}</p>
          <h2
            className="mt-2 text-2xl font-bold tracking-tight text-ink"
            style={{ textWrap: 'balance' }}
          >
            {copy.emptyHeading}
          </h2>
          <p className="mt-2.5 max-w-[54ch] text-[15px] leading-relaxed text-ink-muted">
            {copy.emptyBody}
          </p>

          <dl className="mt-8 space-y-4 border-t border-border-hairline pt-6 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-2 font-semibold text-safe-ink">
                <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.verdictLabel.Safe}</span>
              </dt>
              <dd className="text-right font-mono text-xs tabular-nums text-ink-subtle">
                {copy.safeRange}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-2 font-semibold text-suspicious-ink">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.verdictLabel.Suspicious}</span>
              </dt>
              <dd className="text-right font-mono text-xs tabular-nums text-ink-subtle">
                {copy.suspiciousRange}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="flex items-center gap-2 font-semibold text-scam-ink">
                <ShieldX className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.verdictLabel['Likely Scam']}</span>
              </dt>
              <dd className="text-right font-mono text-xs tabular-nums text-ink-subtle">
                {copy.scamRange}
              </dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border-hairline pt-4 text-xs text-ink-subtle">
          <p>{copy.emptyFooter}</p>
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
          >
            cybercrime.gov.in · 1930
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </section>
    );
  }

  const meta = VERDICT_META[result.verdict];
  const VerdictIcon = meta.icon;
  const activeCopy = RESULT_COPY[result.language];

  return (
    <section
      ref={cardRef}
      aria-live="polite"
      aria-label="Analysis result"
      className="flex scroll-mt-20 flex-col rounded-2xl border border-border-hairline bg-surface p-5 sm:p-6"
    >
      {/* Result Language Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline pb-3">
        <span className="text-xs font-medium text-ink-muted">
          {result.language === 'hi' ? 'परिणाम भाषा' : 'Result language'}
        </span>
        <div
          role="group"
          aria-label="Switch result language"
          className="inline-flex items-center rounded-lg bg-slate-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            aria-pressed={language === 'en'}
            className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'en'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('hi')}
            aria-pressed={language === 'hi'}
            className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'hi'
                ? 'bg-surface text-ink shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            हिन्दी
          </button>
        </div>
      </div>

      {/* Top Verdict Summary */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <RiskGauge score={result.score} verdict={result.verdict} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
            <span className="font-medium text-ink-muted">{result.scamType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{activeCopy.rangeLabel[result.verdict]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeCopy.checkedPrefix} {result.analyzedAt}
            </span>
            {hasStaleResult && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-suspicious-ink">{activeCopy.editedNotice}</span>
              </>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-2">
            <VerdictIcon className={`h-6 w-6 shrink-0 ${meta.ink}`} aria-hidden="true" />
            <h2 className={`text-2xl font-bold tracking-tight ${meta.ink}`}>
              {activeCopy.verdictLabel[result.verdict]}
            </h2>
          </div>

          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{result.summary}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-subtle">
            <span className="font-mono tabular-nums text-ink-muted">
              {activeCopy.aiLabel} {result.aiScore}/100
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-ink-muted">
              {activeCopy.rulesLabel} {result.ruleScore}/100
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold tabular-nums text-ink">
              {activeCopy.combinedLabel} {result.score}/100
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-subtle">{result.scoringNote}</p>
        </div>
      </div>

      {/* Report Action Bar (cybercrime.gov.in + Helpline 1930) */}
      <div
        className={`mt-5 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
          result.verdict === 'Likely Scam'
            ? 'border-scam-border bg-scam-bg/60'
            : result.verdict === 'Suspicious'
              ? 'border-suspicious-border bg-suspicious-bg/60'
              : 'border-border-hairline bg-surface-subtle'
        }`}
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">{activeCopy.reportTitle}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{activeCopy.reportSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              result.verdict === 'Likely Scam'
                ? 'bg-scam-ink text-white hover:bg-rose-800'
                : 'bg-ink text-white hover:bg-slate-800'
            }`}
          >
            <span>{activeCopy.reportButton}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <a
            href="tel:1930"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-border-hairline bg-surface px-3.5 py-2 font-mono text-xs font-semibold tabular-nums text-ink transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <PhoneCall className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>{activeCopy.callHelpline}</span>
          </a>
        </div>
      </div>

      {/* Rule-Based Checks Section */}
      <div className="mt-6 border-t border-border-hairline pt-5">
        <div className="flex items-baseline justify-between gap-2 pb-2.5">
          <h3 className="text-sm font-semibold text-ink">{activeCopy.rulesHeading}</h3>
          <span className="font-mono text-xs tabular-nums text-ink-subtle">
            {activeCopy.rulesCount(result.matchedRuleCount, result.ruleChecks.length)}
          </span>
        </div>

        <ul className="divide-y divide-border-hairline">
          {result.ruleChecks.map((rule) => (
            <li key={rule.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="flex items-center gap-2">
                  {rule.matched ? (
                    <AlertTriangle
                      className="h-4 w-4 shrink-0 text-scam-ink"
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-safe-ink"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-sm font-semibold ${
                      rule.matched ? 'text-ink' : 'text-ink-muted'
                    }`}
                  >
                    {activeCopy.ruleLabel[rule.id] ?? rule.label}
                  </span>
                </div>

                <span className="flex items-center gap-1.5 text-xs whitespace-nowrap">
                  {rule.matched ? (
                    <>
                      <span className="font-semibold text-scam-ink">
                        {activeCopy.matchedLabel}
                      </span>
                      <span aria-hidden="true" className="text-ink-subtle">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-ink-muted">
                        +{rule.points} {activeCopy.ptsUnit}
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-ink-subtle">
                      <Minus className="h-3 w-3" aria-hidden="true" />
                      {activeCopy.clearLabel}
                    </span>
                  )}
                </span>
              </div>

              <p className="mt-1 pl-6 text-xs leading-relaxed text-ink-muted">
                {rule.matched
                  ? result.language === 'hi'
                    ? activeCopy.ruleMatchedReason[rule.id] ?? rule.reason
                    : rule.reason
                  : activeCopy.ruleClearReason[rule.id] ?? rule.reason}
              </p>

              {rule.matched && rule.matches.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-6 text-xs text-ink-subtle">
                  <span>{activeCopy.foundLabel}</span>
                  {rule.matches.map((snippet, idx) => (
                    <span key={`${rule.id}-match-${idx}`} className="font-mono text-[11px] text-ink">
                      “{snippet}”{idx < rule.matches.length - 1 ? ',' : ''}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Inline Highlighted Message / Extracted Screenshot Text Preview */}
      {result.highlightedSegments.length > 0 &&
        (result.analyzedText.length > 0 || result.extractedText.length > 0) && (
          <div className="mt-6 border-t border-border-hairline pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5">
              <h3 className="text-sm font-semibold text-ink">
                {result.hasScreenshot && result.extractedText.length > 0
                  ? activeCopy.extractedHeading
                  : activeCopy.analyzedHeading}
              </h3>
              <span className="text-xs text-ink-subtle">
                {result.matchedRuleCount > 0
                  ? activeCopy.highlightsHint
                  : activeCopy.noHighlightsHint}
              </span>
            </div>

            <p className="whitespace-pre-wrap break-words rounded-xl bg-surface-subtle p-4 text-[14px] leading-7 text-ink">
              {result.highlightedSegments.map((segment, index) => {
                if (!segment.highlightId) {
                  return <span key={`text-${index}`}>{segment.text}</span>;
                }
                return (
                  <mark
                    key={segment.highlightId}
                    className={`rounded px-1 py-0.5 font-medium ${getHighlightClass(segment.severity)}`}
                    title={segment.label}
                  >
                    {segment.text}
                  </mark>
                );
              })}
            </p>
          </div>
        )}

      {/* Red Flags List */}
      <div className="mt-6 border-t border-border-hairline pt-5">
        <div className="flex items-baseline justify-between gap-2 pb-3">
          <h3 className="text-sm font-semibold text-ink">{activeCopy.redFlagsHeading}</h3>
          <span className="font-mono text-xs tabular-nums text-ink-subtle">
            {activeCopy.redFlagsCount(result.redFlags.length)}
          </span>
        </div>

        {result.redFlags.length === 0 ? (
          <p className="py-2 text-sm text-ink-muted">{activeCopy.noRedFlags}</p>
        ) : (
          <ul className="divide-y divide-border-hairline">
            {result.redFlags.map((flag, index) => (
              <li key={`flag-${index}`} className="flex items-start gap-3 py-3 text-sm">
                <span className="mt-0.5 font-mono text-xs tabular-nums text-ink-subtle">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="leading-relaxed text-ink">{flag}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Recommended Actions Checklist */}
      <div className="mt-6 border-t border-border-hairline pt-5">
        <div className="flex items-baseline justify-between gap-2 pb-3">
          <h3 className="text-sm font-semibold text-ink">{activeCopy.adviceHeading}</h3>
          <span className="font-mono text-xs tabular-nums text-ink-subtle">
            {activeCopy.adviceCount(checkedAdviceIds.length, result.advice.length)}
          </span>
        </div>

        <ul className="space-y-1.5">
          {result.advice.map((item) => {
            const isChecked = checkedAdviceIds.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => onToggleAdvice(item.id)}
                  className="flex min-h-[44px] w-full items-start gap-3 rounded-xl px-1 py-2 text-left transition-colors hover:bg-surface-subtle"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isChecked
                        ? 'border-primary bg-primary text-white'
                        : 'border-slate-300 bg-surface text-transparent'
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                  <span
                    className={`min-w-0 flex-1 text-sm leading-relaxed ${
                      isChecked ? 'text-ink-subtle line-through' : 'text-ink'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Honest Disclaimer */}
      <p className="mt-6 border-t border-border-hairline pt-4 text-xs leading-relaxed text-ink-subtle">
        {activeCopy.disclaimer}
      </p>
    </section>
  );
}
