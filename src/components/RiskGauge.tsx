import type { Verdict } from '../types';

interface RiskGaugeProps {
  score: number;
  verdict: Verdict;
}

const VERDICT_STROKE: Record<Verdict, string> = {
  Safe: '#059669',
  Suspicious: '#D97706',
  'Likely Scam': '#E11D48',
};

const VERDICT_TRACK: Record<Verdict, string> = {
  Safe: '#D1FAE5',
  Suspicious: '#FEF3C7',
  'Likely Scam': '#FFE4E6',
};

export function RiskGauge({ score, verdict }: RiskGaugeProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const size = 112;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex h-28 w-28 shrink-0 items-center justify-center"
      role="img"
      aria-label={`Risk score ${clamped} out of 100, verdict ${verdict}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={VERDICT_TRACK[verdict]}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={VERDICT_STROKE[verdict]}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-bold leading-none tabular-nums text-ink">
          {clamped}
        </span>
        <span className="mt-1 font-mono text-[11px] font-medium tabular-nums text-ink-subtle">
          / 100
        </span>
      </div>
    </div>
  );
}
