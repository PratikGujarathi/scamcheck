import { SIGNAL_GUIDE } from '../lib/scamAnalyzer';

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="mt-14 border-t border-border-hairline pt-10 sm:mt-16 sm:pt-12"
    >
      <div className="max-w-2xl">
        <h2
          id="how-it-works-heading"
          className="text-xl font-bold tracking-tight text-ink sm:text-2xl"
          style={{ textWrap: 'balance' }}
        >
          Common signals ScamCheck looks for
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
          Most fraudulent texts and emails rely on the same handful of psychological triggers.
          ScamCheck evaluates messages against these patterns and returns tailored guidance.
        </p>
      </div>

      <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {SIGNAL_GUIDE.map((item, idx) => (
          <div key={item.category} className="border-t border-border-hairline pt-4">
            <p className="text-sm font-semibold text-ink">
              {String(idx + 1).padStart(2, '0')}. {item.category}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.description}</p>
            <p className="mt-2 font-mono text-xs text-ink-subtle">{item.example}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
