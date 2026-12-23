import { motion } from 'motion/react'
import { ArrowUpRight, BookOpen, Bug, Check, Code, Compass, type LucideIcon } from 'lucide-react'
import { aiExample, aiTools, aiUses, type AiUse } from '../../data/ai'
import { sections } from '../../data/site'
import { Chip } from '../common/Chip'
import { Reveal, RevealItem } from '../common/Reveal'
import { Section } from '../common/Section'
import { TiltCard } from '../common/TiltCard'

const icons: Record<AiUse['id'], LucideIcon> = { plan: Compass, code: Code, test: Bug, learn: BookOpen }

export function AiSection() {
  return (
    <Section
      id="ai"
      eyebrow={sections.ai.eyebrow}
      title={sections.ai.title}
      intro={sections.ai.intro}
      aside={
        <ul className="flex flex-wrap gap-2" aria-label="AI tools I use">
          {aiTools.map((t) => (
            <li key={t}>
              <Chip active>{t}</Chip>
            </li>
          ))}
        </ul>
      }
    >
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {aiUses.map((u, i) => {
          const Icon = icons[u.id]
          return (
            <RevealItem key={u.id} delay={0.07 * i} className="h-full">
              <TiltCard className="rounded-2xl">
                <div className="h-full rounded-2xl border border-line/[0.08] bg-ink-900 p-6 transition-colors duration-500 group-hover:border-accent/30">
                  <span className="grid size-11 place-items-center rounded-xl border border-accent/25 bg-accent/[0.08] text-accent">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold tracking-tight text-fg">{u.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fg-muted">{u.body}</p>
                </div>
              </TiltCard>
            </RevealItem>
          )
        })}
      </ol>

      <Reveal className="mt-5 grid overflow-hidden rounded-3xl border border-line/[0.08] bg-ink-900 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="flex flex-col items-start p-7 sm:p-9">
          <p className="font-mono text-[11px] tracking-[0.18em] text-accent uppercase">{aiExample.label}</p>
          <h3 className="mt-3 text-2xl font-semibold tracking-tight text-fg">{aiExample.title}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-fg-muted">{aiExample.body}</p>
          <a
            href={aiExample.link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-accent-soft hover:text-accent lg:mt-auto lg:pt-6"
          >
            {aiExample.link.label} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>

        <div className="border-t border-line/[0.07] bg-ink-950/60 lg:border-t-0 lg:border-l">
          <p className="flex items-center gap-2 border-b border-line/[0.07] px-5 py-3 font-mono text-[11px] text-fg-subtle">
            <span className="flex gap-1.5" aria-hidden="true">
              <span className="size-2 rounded-full bg-accent" />
              <span className="size-2 rounded-full bg-line/20" />
              <span className="size-2 rounded-full bg-line/20" />
            </span>
            {aiExample.logTitle}
          </p>
          <ol className="space-y-5 p-5 font-mono text-[13px] leading-relaxed sm:p-7">
            {aiExample.log.map((l, i) => (
              <li key={l.ask}>
                <motion.p
                  initial={{ opacity: 0, x: -8 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.25 + i * 0.5, duration: 0.5 }}
                  className="flex gap-3 text-fg"
                >
                  <span className="text-accent" aria-hidden="true">
                    ›
                  </span>
                  {l.ask}
                </motion.p>
                <motion.p
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.55 + i * 0.5, duration: 0.5 }}
                  className="mt-1.5 flex gap-3 text-fg-muted"
                >
                  <Check size={13} className="mt-1 shrink-0 text-accent-soft" aria-hidden="true" />
                  {l.result}
                </motion.p>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>
    </Section>
  )
}
