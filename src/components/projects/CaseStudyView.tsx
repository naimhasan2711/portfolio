import type { CaseStudy } from '../../data/types'

const label = 'font-mono text-[11px] tracking-[0.18em] text-fg-subtle uppercase'

/** Problem → decisions → architecture → results, shown inside the project dialog. */
export function CaseStudyView({ study }: { study: CaseStudy }) {
  return (
    <div className="mt-8 space-y-10">
      <section>
        <h4 className={label}>The problem</h4>
        <p className="mt-3 text-[15px] leading-relaxed text-fg">{study.problem}</p>
      </section>

      <section>
        <h4 className={label}>Key decisions</h4>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {study.decisions.map((d, i) => (
            <li key={d.choice} className="surface-inset rounded-2xl border border-line/[0.08] bg-line/[0.02] p-5">
              <span className="font-mono text-[11px] text-accent" aria-hidden="true">
                0{i + 1}
              </span>
              <p className="mt-1.5 text-[15px] font-semibold text-fg">{d.choice}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{d.why}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h4 className={label}>Architecture</h4>
        <div className="edge bg-grid mt-4 rounded-2xl border border-line/[0.08] bg-ink-950/50 p-4 [background-size:28px_28px] sm:p-6">
          {study.diagram.map((row, i) => (
            <div key={row.nodes[0]?.title ?? i}>
              {i > 0 && <Connector label={row.link} />}
              <div className={`grid gap-3 ${row.nodes.length === 3 ? 'sm:grid-cols-3' : row.nodes.length === 2 ? 'grid-cols-2' : 'mx-auto max-w-sm'}`}>
                {row.nodes.map((n) => (
                  <div
                    key={n.title}
                    className={`rounded-xl border px-4 py-3 text-center ${n.accent ? 'border-accent/45 bg-accent/[0.1]' : 'surface-raised border-line/[0.1] bg-ink-900'}`}
                  >
                    <p className="text-sm font-semibold text-fg">{n.title}</p>
                    <p className="mt-0.5 font-mono text-[11px] leading-snug text-fg-muted">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-subtle">Simplified for this page.</p>
      </section>

      <section>
        <h4 className={label}>{study.results.length > 0 ? 'Results' : 'Status'}</h4>
        {study.results.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-3">
            {study.results.map((r) => (
              <li key={r.label} className="min-w-32 flex-1 rounded-2xl border border-accent/25 bg-accent/[0.06] px-5 py-4">
                <p className="text-2xl leading-none font-semibold text-fg">{r.value}</p>
                <p className="mt-2 text-xs leading-snug text-fg-muted">{r.label}</p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-sm leading-relaxed text-fg-muted">{study.outcome}</p>
      </section>
    </div>
  )
}

/** Line between two rows, with data travelling along it. */
function Connector({ label: text }: { label?: string }) {
  return (
    <div className="relative mx-auto h-12 w-px bg-accent/35">
      <span aria-hidden="true" className="absolute -left-[3px] size-[7px] animate-[flow-down_2.2s_ease-in-out_infinite] rounded-full bg-accent-soft motion-reduce:hidden" />
      {text && <span className="absolute top-1/2 left-4 -translate-y-1/2 font-mono text-[11px] whitespace-nowrap text-accent-soft">{text}</span>}
    </div>
  )
}
