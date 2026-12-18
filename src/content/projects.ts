// Copy for the Projects section: three projects, each a row that opens in
// place. Nudge, a desktop app of James's, leads and starts open; then this
// portfolio's own suite; then the separate API suite.
// Lines marked "James" are his own words, carried over from the sections
// this one replaced; lines marked "placeholder" were written by Claude (or
// drafted in the Nudge spec) and are for James to rewrite or sign off. The
// API suite's opened line is still in apiTesting.ts (James).

// The Skills & tools grid tools (see toolCategories.tsx) these projects are
// built, tested or shipped with. The tool strip in Experience points to
// Projects for these, including the ones no role used (GitHub, Vercel).
// Electron and Node.js are Nudge's.
export const projectTools: readonly string[] = [
  'Playwright',
  'Cypress',
  'Vitest',
  'Postman',
  'TypeScript',
  'JavaScript',
  'React',
  'Vite',
  'Electron',
  'Node.js',
  'GitHub',
  'Vercel',
]

export const projectsCopy = {
  // James. Beside each project's name; its accessible name adds the
  // project's, since they all read the same.
  repoLink: 'Repo in Github',
  nudge: {
    // Placeholder.
    name: 'Nudge, a desktop app that gets me to start',
    // James's, tidied by Claude. Shown under the name, open or closed.
    intro: "Starting is the hardest part for me, so I built an app to give me that push in the right direction. I had music projects I cared about and kept not opening; Nudge makes opening them easy, because Start is a single button press. Everything lives in a local SQLite database with no account. My PC and Mac sync through a tiny relay on Cloudflare's free tier, encrypted before it leaves the device, and the phone version is a PWA served from the same relay.",
    // Placeholder.
    testingHeading: "How it's tested",
    // Placeholder.
    testing: 'Every pull request runs unit tests and Playwright end-to-end tests against the real Electron app on Windows. A green suite only means something if the tests can fail, so a nightly job seeds deliberate bugs with Stryker, through a runner I wrote for Playwright and Electron, and counts how many some test catches. The first run found a paste test that could never fail. A health dashboard on the repo tracks all of it over time.',
    // Placeholder. Beside "How it's tested", and named in each stat card's
    // link to the dashboard.
    healthLink: 'Test health dashboard',
  },
  site: {
    // James.
    headline: 'This portfolio tests itself',
    // James's, tidied by Claude.
    description: 'This portfolio is more than just a fancy resume: I built (nay, overbuilt) test automation against it that runs on every pull request and every merge to master.',
    // James. Above the pipeline.
    pipelineLabel: 'The mental model',
  },
  api: {
    // Placeholder.
    name: 'API test suite',
    // James's, tidied by Claude.
    summary: 'To practice API testing for interviews, I built a small example suite against reqres.in, a third-party test API.',
  },
} as const

// Nudge's test health, value then label. Read from the Nudge-App `health`
// branch README (the test health dashboard) on 2026-12-17, at v0.29.0. A
// dated snapshot, not live: refresh it when Nudge cuts a release. Real
// figures only; the mutation score is the combined unit + E2E number.
export const nudgeStats = [
  { value: '285', label: 'unit tests' },
  { value: '188', label: 'E2E tests on the real app' },
  { value: '0', label: 'flaky in the last run' },
  { value: '69%', label: 'of seeded bugs caught' },
] as const

// Nudge's screenshots, in public/projects/nudge/, set as one scene: the
// Today window in front, the project window behind it, the phone over the
// corner, and the focus screen's painting as a glow behind them.
// Dark-mode shots: Nudge's own accent is the site's violet, so light ones
// blur into the field. Sizes are the files' own, so the page reserves their
// space. Window titles are decorative: each alt says what its shot shows.
export const nudgeMedia = {
  today: {
    id: 'today',
    src: '/projects/nudge/nudge-today.webp',
    width: 1600,
    height: 835,
    alt: "Nudge's Today page in dark mode: a card for Song 3 with a Start button and a 10 minute timer, beside Work, Personal and Music sections whose cards each have a red-to-green progress bar.",
    title: 'Nudge · Today',
  },
  project: {
    id: 'project',
    src: '/projects/nudge/nudge-project.webp',
    width: 1345,
    height: 981,
    alt: 'A project page for Release a 4-song EP: 32% done, the next card with a Start button, its cards with progress bars, and a 12-week momentum grid.',
    title: 'Nudge · Release a 4-song EP',
  },
  phone: {
    id: 'phone',
    src: '/projects/nudge/nudge-phone.webp',
    width: 800,
    height: 1276,
    alt: "Nudge on a phone: the Up next card with Start and Not now, today's routines, and section filters.",
  },
  // The focus painting, shrunk, saturated and blurred ahead of time (ffmpeg),
  // with a feathered edge: 2.5 KB, and no live blur to slow scrolling.
  glow: '/projects/nudge/nudge-glow.webp',
} as const
