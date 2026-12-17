import type { Locator } from '@playwright/test'
import { test, expect } from './fixtures'

// A print's tilt, in degrees, read from its computed transform.
const tiltOf = (print: Locator) =>
  print.evaluate((element) => {
    const { a, b } = new DOMMatrix(getComputedStyle(element).transform)
    return Math.round((Math.atan2(b, a) * 180) / Math.PI * 10) / 10
  })

test.describe('projects', () => {
  test("the pipeline draws the site's CI in tiers, and each stage opens its code", async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage
    await projects.openSite()

    await expect(projects.stage('e2e')).toHaveAttribute('data-state', 'checked')
    await expect(projects.activeFileNote).toHaveText('Tier 3 of 3 · e2e-tests.yml, called by ci.yml')

    await projects.selectStage('unit')
    await expect(projects.fileTab('CopyButton.test.tsx')).toBeVisible()
    await expect(projects.activeFileNote).toHaveText('Tier 2 of 3 · unit-tests.yml, called by ci.yml')

    await projects.selectStage('component')
    await expect(projects.fileTab('CopyButton.cy.tsx')).toBeVisible()
    await expect(projects.activeFileNote).toHaveText('Tier 2 of 3 · component-tests.yml, called by ci.yml')

    // The first tier has no tests of its own: its lint rules, then its workflow.
    await projects.selectStage('static')
    await expect(projects.activeFilePath).toHaveText('eslint.config.js')
    await expect(projects.activeFileNote).toHaveText('Tier 1 of 3 · lint-and-build.yml, called by ci.yml')

    // The first node is the pipeline file, which runs the tiers.
    await projects.selectStage('pipeline')
    await expect(projects.activeFilePath).toHaveText('.github/workflows/ci.yml')
    await expect(projects.activeCodePanel).toContainText('needs: [unit, component]')
  })

  test('the index opens only the project it names, at the top of the page', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage
    // Where a project lands: its top just under the sticky bar.
    const offsetFromLanding = (project: typeof projects.apiProject) =>
      project.evaluate((element) =>
        Math.abs(element.getBoundingClientRect().top - parseFloat(getComputedStyle(element).scrollMarginTop)),
      )

    await projects.indexLink(/API/).click()

    await expect(projects.apiToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(projects.siteToggle).toHaveAttribute('aria-expanded', 'false')
    await expect.poll(() => offsetFromLanding(projects.apiProject)).toBeLessThan(2)

    await expect(projects.nudgeToggle).toHaveAttribute('aria-expanded', 'false')

    await projects.indexLink(/tests itself/).click()

    await expect(projects.siteToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(projects.apiToggle).toHaveAttribute('aria-expanded', 'false')
    await expect.poll(() => offsetFromLanding(projects.siteProject)).toBeLessThan(2)

    await projects.indexLink(/Nudge/).click()

    await expect(projects.nudgeToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(projects.siteToggle).toHaveAttribute('aria-expanded', 'false')
    await expect.poll(() => offsetFromLanding(projects.nudgeProject)).toBeLessThan(2)
  })

  test('switching framework changes the file tabs and visible code', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage
    await projects.openSite()

    await expect(projects.fileTab('case-studies.spec.ts')).toBeVisible()
    await expect(projects.activeCodePanel).toContainText("from './fixtures'")

    await projects.selectFramework('cypress')

    await expect(projects.fileTab('case-studies.cy.ts')).toBeVisible()
    await expect(projects.activeCodePanel).toContainText('new PortfolioPage()')
  })

  test('switching file tabs changes the visible code and file path', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage
    await projects.openSite()

    await expect(projects.activeFilePath).toHaveText('e2e/playwright/case-studies.spec.ts')

    await projects.selectFile('playwright.config.ts')

    await expect(projects.activeFilePath).toHaveText('playwright.config.ts')
    await expect(projects.activeCodePanel).toContainText('defineConfig')
  })

  test('the API suite sits closed under its own name, and opens to its own code', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage

    await expect(projects.apiProject.getByRole('heading', { level: 3 })).toBeVisible()
    await expect(projects.apiToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(projects.apiActiveCodePanel).toBeHidden()

    await projects.apiToggle.click()

    await expect(projects.apiActiveCodePanel).toBeVisible()
    await expect(projects.apiActiveCodePanel).toContainText('request.get')

    await projects.apiToolOption('postman').click()

    await expect(projects.apiActiveCodePanel).toContainText('pm.test')
  })

  test('Nudge leads, open, with only it open, and links its own repo', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const { projects } = portfolioPage

    await expect(projects.nudgeToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(projects.siteToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(projects.apiToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(projects.nudgeRepoLink).toHaveAttribute('href', 'https://github.com/WRTHY/Nudge-App')
  })

  test("every Nudge screenshot loads and says what it shows", async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const images = portfolioPage.projects.nudgeProject.getByRole('img')

    await expect(images).toHaveCount(4)
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded()
      expect((await image.getAttribute('alt'))?.length).toBeGreaterThan(20)
      // Loaded, not a broken-image box.
      await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
  })

  test('a hovered print straightens and comes to the top', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const print = portfolioPage.projects.print('project')
    await print.scrollIntoViewIfNeeded()

    expect(await tiltOf(print)).toBe(4)

    await print.hover()

    await expect.poll(() => tiltOf(print)).toBe(0)
    await expect(print).toHaveCSS('z-index', '10')
  })

  test('the clip plays on a loop, muted, named for screen readers', async ({ portfolioPage }) => {
    await portfolioPage.goto()
    const video = portfolioPage.projects.print('clip').locator('video')

    await expect(video).toHaveAttribute('aria-label', /progress bar/)
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.muted && element.loop)).toBe(true)
  })

  test.describe('with reduced motion', () => {
    // Inside contextOptions: Playwright 1.62 has no top-level reducedMotion
    // option, and silently ignores one passed to test.use.
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('the clip is a still, with no video to start playing', async ({ portfolioPage }) => {
      await portfolioPage.goto()
      const clip = portfolioPage.projects.print('clip')

      await expect(clip.locator('video')).toHaveCount(0)
      await expect(clip.getByRole('img', { name: /progress bar/ })).toHaveAttribute('src', /poster/)
    })
  })
})
