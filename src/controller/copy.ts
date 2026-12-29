// The few words the controller page shows before anything is opened. Each is
// a shorter cut of a line already on the site; the full lines, from
// src/content, are in the opened item. Placeholders for James to rewrite.

/** By experience id: the one line under each role. */
export const jobLines: Record<string, string> = {
  'eventric-qa-lead': 'Reviewed 65+ release candidates and prevented 105+ escaped defects.',
  'eventric-sdet': 'Eventric’s first QA hire. Built the company’s first Cypress E2E framework.',
  'fubo-gaming-qa-specialist': 'Tested a sportsbook app on web and native mobile.',
  'scientific-games-software-quality-engineer': 'Owned the full QA lifecycle for 6 video slot games.',
}

export const workLines = {
  nudge: {
    name: 'Nudge',
    line: 'A desktop app that gets me to start. One card, one short timer.',
    kind: 'Desktop app',
  },
  site: {
    line: 'Test automation on every pull request and every merge.',
    kind: 'Test automation',
  },
  api: {
    line: 'A small example suite against a third-party test API.',
    kind: 'API testing sample',
  },
} as const

/** 'Jan 2025 – Aug 2026' as '2025 to 2026'; one year alone when it's the same. */
export function yearsOf(dates: string): string {
  const years = [...new Set(dates.match(/\d{4}/g) ?? [])]
  return years.join(' to ')
}
