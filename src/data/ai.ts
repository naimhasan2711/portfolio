/**
 * ─────────────────────────────────────────────────────────────
 *  AI IN MY WORK — confirmed by Nakibul (not from the CV).
 *  Only list tools and uses that are true today.
 * ─────────────────────────────────────────────────────────────
 */
export const aiTools = ['Claude Code', 'GitHub Copilot']

export interface AiUse {
  id: 'plan' | 'code' | 'test' | 'learn'
  title: string
  body: string
}

/** Where AI helps, in the order work usually happens. */
export const aiUses: AiUse[] = [
  { id: 'plan', title: 'Design & planning', body: 'Exploring architecture options and breaking work down into clear steps.' },
  { id: 'code', title: 'Writing & refactoring', body: 'Drafting code, taking care of boilerplate and reshaping what already exists.' },
  { id: 'test', title: 'Tests & debugging', body: 'Generating tests and tracing bugs and crashes back to their cause.' },
  { id: 'learn', title: 'Docs & learning', body: 'Writing documentation, explaining code and picking up new technologies.' },
]
