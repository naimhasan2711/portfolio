/**
 * ─────────────────────────────────────────────────────────────
 *  AI IN MY WORK — confirmed by Nakibul (not from the CV).
 *  Only list tools and uses that are true today.
 *  TODO: add AI work done at BJIT once there is a description
 *  that can be shared publicly.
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

/** A real example: how this website was made. Steps are paraphrased from the actual sessions. */
export const aiExample = {
  label: 'Real example',
  title: 'This website',
  body: 'I set the direction, reviewed each version and made the design calls. Claude Code wrote the React, TypeScript and Three.js.',
  link: { label: 'See the code', href: 'https://github.com/naimhasan2711/portfolio' },
  logTitle: 'portfolio — build log, paraphrased',
  log: [
    { ask: 'Replace the 3D desk with something that explains software.', result: 'Built a live system map' },
    { ask: 'Make it broader than mobile, and include AI.', result: 'Added an AI core, laptop and phone' },
    { ask: 'The contact form is not sending email. Fix it.', result: 'Traced it to a missing key and switched to a free form service' },
  ],
}
