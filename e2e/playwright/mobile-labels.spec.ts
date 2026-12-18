import type { Locator } from '@playwright/test'
import { test, expect } from './fixtures'

// The section labels are single words or short phrases set in the display
// face at phone sizes ("Experience" used to drop onto its own line in the
// old mobile info card). On the narrowest phones each label should still
// sit on one line, inside its box, in both the hamburger menu and the
// section headings.
const WIDTHS = [320, 360, 375, 390, 414, 430]
const SECTIONS = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'case-studies', label: 'Case Studies' },
] as const

// How many lines the label itself (the element's first text node, so not a
// raised count like "Projects (2)") lays out on, and whether it fits inside
// the element's parent.
async function measure(locator: Locator) {
  return locator.evaluate((el) => {
    const label = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!
    const range = document.createRange()
    range.selectNodeContents(label)
    const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)))
    const text = range.getBoundingClientRect()
    const box = el.parentElement!.getBoundingClientRect()
    return { lines: tops.size, fits: text.left >= box.left - 0.5 && text.right <= box.right + 0.5 }
  })
}

for (const width of WIDTHS) {
  test.describe(`section labels at ${width}px`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('menu links stay on one line', async ({ portfolioPage }) => {
      await portfolioPage.goto()
      await portfolioPage.nav.openMenu()

      for (const { id, label } of SECTIONS) {
        const link = portfolioPage.nav.mobileLink(id)
        await expect(link).toBeVisible()
        await expect(link).toHaveText(label)
        expect(await measure(link), label).toEqual({ lines: 1, fits: true })
      }
    })

    test('section headings stay on one line', async ({ portfolioPage, page }) => {
      await portfolioPage.goto()

      for (const { id, label } of SECTIONS) {
        const heading = portfolioPage
          .section(id)
          .getByRole('heading', { level: 2, name: label, exact: true })
        await expect(heading).toBeAttached()
        expect(await measure(heading), label).toEqual({ lines: 1, fits: true })
      }
      // Nothing pushes the page wider than the phone.
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  })
}
