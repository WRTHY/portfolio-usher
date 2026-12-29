import { test as base, expect } from '@playwright/test'
import { ControllerPage } from './pages/ControllerPage.page'
import { formatViolations, scanForViolations } from './support/axe'

const test = base.extend<{ controller: ControllerPage }>({
  controller: async ({ page }, use) => {
    await use(new ControllerPage(page))
  },
})

test.describe('Controller page', () => {
  test.beforeEach(async ({ controller }) => {
    await controller.goto()
  })

  test('the top bar goes straight to each section and names it', async ({ controller }) => {
    for (const [name, id] of [
      ['Projects', 'projects'],
      ['Experience', 'experience'],
      ['Case Studies', 'case-studies'],
    ] as const) {
      await controller.menuLink(name).click()
      await expect.poll(() => controller.distanceFrom(id)).toBe(0)
      await expect(controller.menuLink(name)).toHaveAttribute('aria-current', 'true')
      await expect(controller.menu.locator('[aria-current]')).toHaveCount(1)
    }
  })

  test('one swipe leaves the hero, and one swipe moves one role', async ({ controller }) => {
    await controller.swipe(60)
    await expect.poll(() => controller.distanceFrom('experience')).toBe(0)
    await expect(controller.item('eventric-qa-lead')).toBeVisible()

    await controller.swipe(60)
    await expect(controller.item('eventric-sdet')).toBeVisible()
    await expect(controller.item('eventric-qa-lead')).toBeHidden()

    // The fading end of a swipe is not a second one.
    await controller.page.waitForTimeout(1200)
    await expect(controller.item('eventric-sdet')).toBeVisible()
  })

  test('a section ends in a list of everything in it, and a row goes back to its item', async ({ controller }) => {
    await controller.goToSection('Experience')
    const list = controller.page.getByRole('list', { name: 'All experience' })
    for (let i = 0; i < 4; i++) {
      await expect(list).toBeHidden()
      await controller.swipe(60)
      await controller.page.waitForTimeout(500)
    }
    await expect(list).toBeVisible()
    await list.getByRole('button', { name: 'QA Specialist' }).click()
    await expect(controller.item('fubo-gaming-qa-specialist')).toBeVisible()
    await expect(list).toBeHidden()
  })

  test('an open role scrolls inside itself, and a swipe from its end moves on', async ({ controller, page }) => {
    await controller.goToSection('Experience')
    const item = controller.item('eventric-qa-lead')
    const toggle = controller.toggle('QA Lead / Senior SDET')
    await expect(item).toBeVisible()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(item.getByText('Owned QA strategy and releases across 8 products')).toBeVisible()
    const y = await controller.scrollY()

    const scrolled = () => item.evaluate((el) => el.scrollTop)
    const left = () => item.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
    await item.hover()
    await page.mouse.wheel(0, 100)
    await expect.poll(scrolled).toBeGreaterThan(50)
    await page.mouse.wheel(0, 5000)
    await expect.poll(left).toBeLessThanOrEqual(1)
    expect(await controller.scrollY()).toBe(y)
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await page.waitForTimeout(300)
    await controller.swipe(60)
    await expect(controller.item('eventric-sdet')).toBeVisible()
    await expect(item).toBeHidden()
    await controller.swipe(-60)
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  test('the crossfader and the cards pick a case study, and the front one opens', async ({ controller, page }) => {
    await controller.goToSection('Case Studies')
    await expect(controller.card('CS 1')).toHaveAttribute('data-front')

    const box = (await controller.crossfader.boundingBox())!
    await page.mouse.move(box.x + 14, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 14, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
    await expect(controller.card('CS 4')).toHaveAttribute('data-front')

    await controller.card('CS 4').click()
    await expect(controller.reader).toBeVisible()
    await expect(controller.reader.getByRole('heading', { name: 'Outcome' })).toBeAttached()
    await page.keyboard.press('Escape')
    await expect(controller.reader).toBeHidden()
    await expect(controller.card('CS 4')).toBeFocused()
  })

  test('the footer covers the page from any section, and lowering it changes nothing', async ({ controller, page }) => {
    await controller.goToSection('Projects')
    await controller.peek.click()
    await expect(controller.footer.getByRole('link', { name: 'Email me' })).toBeInViewport()
    await expect(controller.item('nudge')).toBeVisible()
    expect(await controller.distanceFrom('projects')).toBe(0)

    await page.keyboard.press('Escape')
    await expect(controller.footer).toBeHidden()
    await expect(controller.peek).toBeFocused()
    expect(await controller.distanceFrom('projects')).toBe(0)
  })

  test('the footer’s links go to their sections', async ({ controller }) => {
    await controller.peek.click()
    await controller.footer.getByRole('link', { name: 'Case Studies' }).click()
    await expect.poll(() => controller.distanceFrom('case-studies')).toBe(0)
    await expect(controller.footer).toBeHidden()
  })

  test('the hero’s wheels go to their sections', async ({ controller, page }) => {
    // By its visible edge: most of each wheel is off the screen.
    const box = (await page.getByRole('link', { name: 'Go to Projects' }).boundingBox())!
    await page.mouse.click(box.x + 40, box.y + box.height / 2)
    await expect.poll(() => controller.distanceFrom('projects')).toBe(0)
  })

  test('has no WCAG 2.1 AA violations, closed or open', async ({ controller, page }) => {
    const expectNone = async () => {
      const violations = await scanForViolations(page)
      expect(violations.length, formatViolations(violations)).toBe(0)
    }

    await expectNone()
    await controller.goToSection('Experience')
    await controller.toggle('QA Lead / Senior SDET').click()
    await page.waitForTimeout(600)
    await expectNone()
    await controller.goToSection('Case Studies')
    await controller.card('CS 1').click()
    await page.waitForTimeout(600)
    await expectNone()
  })
})

test('the intro plays once a session, and any key skips it', async ({ controller, page }) => {
  await controller.goto({ intro: true })
  await expect(controller.intro).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(controller.intro).toBeHidden()
  await page.reload()
  await controller.menu.waitFor()
  await expect(controller.intro).toHaveCount(0)
})

test('with reduced motion there is no intro, and the page scrolls natively', async ({ controller, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await controller.goto({ intro: true })
  await expect(controller.intro).toHaveCount(0)
  await controller.menuLink('Projects').click()
  await expect(controller.item('nudge')).toBeVisible()
  await expect.poll(() => controller.distanceFrom('projects')).toBe(0)
})
