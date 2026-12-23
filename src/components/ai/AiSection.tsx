import { BookOpen, Bug, Code, Compass, type LucideIcon } from 'lucide-react'
import { aiTools, aiUses, type AiUse } from '../../data/ai'
import { sections } from '../../data/site'
import { Chip } from '../common/Chip'
import { RevealItem } from '../common/Reveal'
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
                <div className="surface h-full rounded-2xl border border-line/[0.08] bg-ink-900 p-6 transition-colors duration-500 group-hover:border-accent/30">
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
    </Section>
  )
}
